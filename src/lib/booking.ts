import type {
  Allocation,
  Animal,
  Booking,
  BookingStatus,
  InstalmentItem,
  InstalmentPlan,
  Organiser,
  Package,
  Programme,
} from '@/data/types';
import { addMonths } from './dates';
import { round2 } from './money';

export const INSTALMENT_CUTOFF_DAYS = 7;

export function isListed(p: Programme, org?: Organiser) {
  return !!org && org.status === 'approved' && (p.status === 'live' || p.status === 'approved');
}

export function instalmentItemStatus(item: InstalmentItem, now = new Date()): 'dibayar' | 'akan_datang' | 'tertunggak' {
  if (item.paidAt) return 'dibayar';
  return new Date(item.due).getTime() < now.getTime() - 86400_000 ? 'tertunggak' : 'akan_datang';
}

/** Status shown to users, derived from stored status + time + instalments */
export function effectiveStatus(b: Booking, now = new Date()): BookingStatus {
  if (b.status === 'dibatalkan' || b.status === 'dipulangkan') return b.status;
  if (b.status === 'menunggu_bayaran' || b.status === 'tamat_tempoh') {
    return new Date(b.expiresAt).getTime() < now.getTime() ? 'tamat_tempoh' : 'menunggu_bayaran';
  }
  if (b.plan === 'instalment' && b.instalment) {
    const items = b.instalment.schedule;
    if (items.every((i) => i.paidAt)) return 'dibayar';
    if (items.some((i) => instalmentItemStatus(i, now) === 'tertunggak')) return 'tertunggak';
    return 'ansuran_aktif';
  }
  return b.status;
}

/** Has money been received for this booking (at least the first payment)? */
export function isConfirmed(b: Booking) {
  const s = effectiveStatus(b);
  return s === 'dibayar' || s === 'ansuran_aktif' || s === 'tertunggak';
}

export function paidAmount(b: Booking) {
  if (b.plan === 'instalment' && b.instalment) {
    return round2(b.instalment.schedule.filter((i) => i.paidAt).reduce((a, i) => a + i.amount, 0));
  }
  return isConfirmed(b) ? b.total : 0;
}

export function nextDue(b: Booking): InstalmentItem | undefined {
  return b.instalment?.schedule.find((i) => !i.paidAt);
}

/** Last allowed instalment date for a programme */
export function instalmentDeadline(p: Programme) {
  const s = new Date(p.slaughterDates[0]);
  return new Date(s.getTime() - INSTALMENT_CUTOFF_DAYS * 86400_000);
}

/** Does an N-month plan starting at `start` finish before the cut-off? */
export function monthsFit(months: number, start: Date, p: Programme) {
  const last = addMonths(start, months - 1);
  return last.getTime() <= instalmentDeadline(p).getTime();
}

export function buildInstalment(
  total: number,
  months: number,
  start: Date,
  method: InstalmentPlan['method'],
): InstalmentPlan {
  const monthly = Math.floor((total / months) * 100) / 100;
  const schedule: InstalmentItem[] = [];
  let acc = 0;
  for (let i = 0; i < months; i++) {
    const amount = i === months - 1 ? round2(total - acc) : monthly;
    acc = round2(acc + amount);
    schedule.push({ no: i + 1, due: addMonths(start, i).toISOString(), amount });
  }
  return { months, monthly, method, schedule, finalDue: schedule[schedule.length - 1].due };
}

export function sharesFor(pkg: Package, units: number) {
  return pkg.type === 'seekor_lembu' ? units * 7 : units;
}

export function capacityFor(pkg: Package) {
  return pkg.type === 'bahagian_lembu' || pkg.type === 'unta' ? 7 : pkg.type === 'seekor_lembu' ? 7 : 1;
}

export function animalTypeFor(pkg: Package): Animal['type'] {
  return pkg.type === 'kambing' ? 'kambing' : pkg.type === 'unta' ? 'unta' : 'lembu';
}

function nextTag(animals: Animal[], type: Animal['type']) {
  const prefix = type === 'kambing' ? 'K' : type === 'unta' ? 'U' : 'L';
  const base = type === 'kambing' ? 100 : 0;
  const max = animals
    .filter((a) => a.tag.startsWith(prefix + '-'))
    .reduce((m, a) => Math.max(m, Number(a.tag.slice(2)) || 0), base);
  return `${prefix}-${String(max + 1).padStart(3, '0')}`;
}

/** After a refund frees slots, a full (not yet slaughtered) shared animal goes back to 'mengisi'. */
export function reopenAnimals(animals: Animal[], tags: string[], at: string, by: string): Animal[] {
  return animals.map((a) =>
    tags.includes(a.tag) && a.status === 'sedia' && a.capacity > 1 && !a.wholeBookingRef
      ? { ...a, status: 'mengisi', history: [...a.history, { status: 'mengisi', label: 'Slot dibuka semula selepas pemulangan', at, by }] }
      : a,
  );
}

export function animalFill(animal: Animal, bookings: Booking[]) {
  let n = 0;
  for (const b of bookings) for (const a of b.allocations) if (a.tag === animal.tag) n++;
  return n;
}

/**
 * Allocate a confirmed booking's names to animals.
 * Shares fill an animal up to 7 before the next tag opens; a 7-share booking (or seekor lembu) takes a fresh animal.
 */
export function allocate(
  animals: Animal[],
  bookings: Booking[],
  programme: Programme,
  pkg: Package,
  booking: Booking,
  at: string,
): { animals: Animal[]; allocations: Allocation[] } {
  const list = [...animals];
  const allocations: Allocation[] = [];
  const type = animalTypeFor(pkg);
  const cap = capacityFor(pkg);
  const implementerId = programme.implementerIds[0];
  const make = (whole?: boolean): Animal => {
    const a: Animal = {
      tag: nextTag(list, type),
      type,
      programmeId: programme.id,
      capacity: cap,
      localCost: pkg.localCost ?? (pkg.type === 'bahagian_lembu' ? programme.packages.find((x) => x.type === 'seekor_lembu')?.localCost : undefined),
      status: 'mengisi',
      media: [],
      implementerId,
      wholeBookingRef: whole ? booking.ref : undefined,
      history: [{ status: 'mengisi', label: 'Haiwan dibuka untuk peserta', at, by: 'Sistem' }],
    };
    list.push(a);
    return a;
  };
  const fill = new Map<string, number>();
  for (const a of list) fill.set(a.tag, animalFill(a, bookings));
  const markFull = (a: Animal) => {
    const i = list.findIndex((x) => x.tag === a.tag);
    if (list[i].status === 'mengisi')
      list[i] = {
        ...list[i],
        status: 'sedia',
        history: [...list[i].history, { status: 'sedia', label: 'Penuh 7/7 — sedia untuk sembelihan', at, by: 'Sistem' }],
      };
  };

  const names = booking.names;
  if (type === 'lembu' && (pkg.type === 'seekor_lembu' || names.length === 7)) {
    // whole animals, 7 names each
    for (let i = 0; i < names.length; i += 7) {
      const a = make(true);
      for (let j = 0; j < 7 && i + j < names.length; j++) allocations.push({ tag: a.tag, shareNo: j + 1 });
      fill.set(a.tag, 7);
      markFull(a);
    }
  } else if (cap === 1) {
    for (let i = 0; i < names.length; i++) {
      const a = make();
      allocations.push({ tag: a.tag, shareNo: 1 });
      fill.set(a.tag, 1);
      markFull(a);
    }
  } else {
    for (let i = 0; i < names.length; i++) {
      let a = list.find(
        (x) =>
          x.programmeId === programme.id &&
          x.type === type &&
          x.status === 'mengisi' &&
          !x.wholeBookingRef &&
          (fill.get(x.tag) ?? 0) < x.capacity,
      );
      if (!a) a = make();
      const n = (fill.get(a.tag) ?? 0) + 1;
      fill.set(a.tag, n);
      // lowest free slot number (slots can be freed by refunds)
      const used = new Set([...bookings.flatMap((b) => b.allocations), ...allocations].filter((x) => x.tag === a!.tag).map((x) => x.shareNo));
      let slot = 1;
      while (used.has(slot)) slot++;
      allocations.push({ tag: a.tag, shareNo: slot });
      if (n >= a.capacity) markFull(a);
    }
  }
  return { animals: list, allocations };
}

export const NAME_HINTS: [RegExp, string][] = [
  [/\bbnti\b/i, 'binti'],
  [/\bbinit\b/i, 'binti'],
  [/\bbint\b/i, 'binti'],
  [/\bbni\b/i, 'bin'],
  [/\bbn\b/i, 'bin'],
  [/\barwa\b/i, '(arwah)'],
  [/\balmarhum\b/i, '(arwah)'],
  [/\bmuhamad\b/i, 'Muhammad'],
];

export function nameHint(v: string): string | null {
  for (const [re, fix] of NAME_HINTS) {
    if (re.test(v)) {
      const m = v.match(re)![0];
      return `Adakah anda maksudkan "${fix}" bukan "${m}"?`;
    }
  }
  return null;
}
export function applyNameHint(v: string): string {
  let out = v;
  for (const [re, fix] of NAME_HINTS) out = out.replace(re, fix);
  return out;
}
