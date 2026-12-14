import { useMemo } from 'react';
import { useStore } from './store';
import type { Agent, Booking, Organiser, Programme, ShareLink, Transaction } from '@/data/types';
import { effectiveStatus, isConfirmed, isListed, sharesFor } from '@/lib/booking';
import { splitForTx, sumSplits, type Split } from '@/lib/fees';

export interface TxRow {
  tx: Transaction;
  booking: Booking;
  programme: Programme;
  organiser: Organiser;
  split: Split;
}

type S = ReturnType<typeof useStore.getState>;

let cacheKey: unknown[] = [];
let cacheVal: TxRow[] = [];

/** Every transaction joined with its booking, programme, organiser and fee split. Memoised on store slices. */
export function txRows(s: S): TxRow[] {
  const key = [s.transactions, s.bookings, s.programmes, s.organisers, s.fees];
  if (key.every((k, i) => k === cacheKey[i])) return cacheVal;
  const bMap = new Map(s.bookings.map((b) => [b.ref, b]));
  const pMap = new Map(s.programmes.map((p) => [p.id, p]));
  const oMap = new Map(s.organisers.map((o) => [o.id, o]));
  const rows: TxRow[] = [];
  for (const tx of s.transactions) {
    const booking = bMap.get(tx.bookingRef);
    if (!booking) continue;
    const programme = pMap.get(booking.programmeId);
    if (!programme) continue;
    const organiser = oMap.get(programme.organiserId)!;
    const split = splitForTx(tx, { booking, programme, organiser, fees: s.fees, agentCredited: !!booking.agentCode });
    rows.push({ tx, booking, programme, organiser, split });
  }
  rows.sort((a, b) => b.tx.paidAt.localeCompare(a.tx.paidAt));
  cacheKey = key;
  cacheVal = rows;
  return rows;
}

export function useTxRows(filter?: (r: TxRow) => boolean) {
  const transactions = useStore((s) => s.transactions);
  const bookings = useStore((s) => s.bookings);
  const programmes = useStore((s) => s.programmes);
  const organisers = useStore((s) => s.organisers);
  const fees = useStore((s) => s.fees);
  return useMemo(() => {
    const all = txRows({ transactions, bookings, programmes, organisers, fees } as S);
    return filter ? all.filter(filter) : all;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions, bookings, programmes, organisers, fees, filter]);
}

export const totals = (rows: TxRow[]) => sumSplits(rows.map((r) => r.split));

/** Shares / units sold per package (confirmed bookings + live unpaid links that still hold the slot) */
export function soldByPackage(bookings: Booking[], programmeId: string) {
  const m = new Map<string, number>();
  for (const b of bookings) {
    if (b.programmeId !== programmeId) continue;
    const st = effectiveStatus(b);
    if (st === 'dibatalkan' || st === 'tamat_tempoh' || st === 'dipulangkan') continue;
    m.set(b.packageId, (m.get(b.packageId) ?? 0) + b.units);
  }
  return m;
}

export function programmeFill(p: Programme, bookings: Booking[]) {
  const sold = soldByPackage(bookings, p.id);
  let q = 0;
  let s = 0;
  for (const pkg of p.packages) {
    const shares = pkg.type === 'seekor_lembu' ? 7 : 1;
    q += pkg.quota * shares;
    s += (sold.get(pkg.id) ?? 0) * shares;
  }
  return { sold: s, quota: q, pct: q ? Math.min(100, Math.round((s / q) * 100)) : 0 };
}

export function minPrice(p: Programme) {
  return Math.min(...p.packages.map((x) => x.price));
}

export function useListedProgrammes() {
  const programmes = useStore((s) => s.programmes);
  const organisers = useStore((s) => s.organisers);
  return useMemo(
    () => programmes.filter((p) => isListed(p, organisers.find((o) => o.id === p.organiserId))),
    [programmes, organisers],
  );
}

export function sharesOf(b: Booking, p?: Programme) {
  const pkg = p?.packages.find((x) => x.id === b.packageId);
  return pkg ? sharesFor(pkg, b.units) : b.names.length;
}

export function linkStats(l: ShareLink, bookings: Booking[], rows: TxRow[]) {
  const match = (b: Booking) => {
    if (l.ownerType === 'agent') return b.agentCode === l.ownerId && b.programmeId === l.programmeId;
    if (l.ownerType === 'koperasi') return b.source === 'koperasi_link' && b.koperasiId === l.ownerId;
    return b.linkId === l.id;
  };
  const bs = bookings.filter(match);
  const confirmed = bs.filter(isConfirmed);
  const refs = new Set(confirmed.map((b) => b.ref));
  const sales = rows.filter((r) => refs.has(r.booking.ref)).reduce((a, r) => a + r.split.gross, 0);
  return { bookings: confirmed.length, sales, all: bs.length };
}

export function agentStats(a: Agent, rows: TxRow[], bookings: Booking[]) {
  const mine = rows.filter((r) => r.booking.agentCode === a.code);
  const t = sumSplits(mine.map((r) => r.split));
  const paid = mine.filter((r) => r.tx.settlement === 'diselesaikan').reduce((x, r) => x + r.split.agent, 0);
  const bk = bookings.filter((b) => b.agentCode === a.code);
  const confirmed = bk.filter(isConfirmed);
  const shares = confirmed.reduce((x, b) => x + b.names.length, 0);
  return { sales: t.gross, commission: t.agent, paid, due: t.agent - paid, shares, bookings: confirmed.length, customers: bk.length };
}
