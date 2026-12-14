import { BRAND_NAME, WHATSAPP_NUMBER, antiScamText } from '@/brand';
import { DEFAULT_FEES } from '@/lib/fees';
import { allocate, buildInstalment, monthsFit, reopenAnimals } from '@/lib/booking';
import { addDays, addHours } from '@/lib/dates';
import { bookingRef, mulberry32, token } from '@/lib/ids';
import { SEED_AGENTS, SEED_IMPLEMENTERS, SEED_KOPERASI, SEED_ORGANISERS } from './organisers';
import { SEED_PROGRAMMES } from './programmes';
import type {
  Animal,
  Booking,
  BookingSource,
  Complaint,
  DistributionReport,
  FeeSettings,
  Implementer,
  Koperasi,
  Member,
  Organiser,
  PlatformSettings,
  Programme,
  Settlement,
  ShareLink,
  Transaction,
  UploadItem,
  Agent,
} from './types';

export const SEED_NOW = new Date('2026-12-14T10:00:00+08:00');

const LELAKI = ['Ahmad', 'Muhammad', 'Mohd Faiz', 'Hafiz', 'Aiman', 'Syafiq', 'Firdaus', 'Azlan', 'Hakim', 'Khairul', 'Rizwan', 'Iskandar', 'Zulkifli', 'Hisham', 'Nazrin', 'Amirul', 'Shahrul', 'Kamarul', 'Rosli', 'Ismail', 'Yusof', 'Hamdan', 'Fadzil', 'Saiful', 'Azhar'];
const PEREMPUAN = ['Nur Aisyah', 'Siti Khadijah', 'Nurul Huda', 'Fatimah', 'Aminah', 'Zainab', 'Nor Azura', 'Farah', 'Syazwani', 'Hidayah', 'Aishah', 'Rohani', 'Salmah', 'Mariam', 'Noraini', 'Halimah', 'Suraya', 'Izzati', 'Atikah', 'Rahimah', 'Wan Nora', 'Sakinah'];
const BAPA = ['Abdullah', 'Ismail', 'Hassan', 'Ibrahim', 'Othman', 'Ahmad', 'Yusof', 'Hamid', 'Rahman', 'Salleh', 'Mahmud', 'Omar', 'Ali', 'Kassim', 'Daud', 'Musa', 'Jaafar', 'Harun', 'Idris', 'Zakaria'];
const BANKS = ['Maybank2u', 'CIMB Clicks', 'Bank Islam', 'RHB Now', 'Public Bank', 'Bank Rakyat', 'AmOnline', 'Hong Leong Connect'];

export interface SeedData {
  organisers: Organiser[];
  koperasi: Koperasi[];
  members: Member[];
  programmes: Programme[];
  animals: Animal[];
  agents: Agent[];
  shareLinks: ShareLink[];
  bookings: Booking[];
  transactions: Transaction[];
  settlements: Settlement[];
  reports: DistributionReport[];
  complaints: Complaint[];
  implementers: Implementer[];
  fees: FeeSettings;
  platform: PlatformSettings;
  uploadQueue: UploadItem[];
  bookingSeq: number;
}

export function buildSeed(): SeedData {
  const rand = mulberry32(14481448);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const between = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  const chance = (p: number) => rand() < p;

  const personName = (opts?: { female?: boolean; arwahChance?: number }) => {
    const female = opts?.female ?? chance(0.5);
    const n = female ? `${pick(PEREMPUAN)} binti ${pick(BAPA)}` : `${pick(LELAKI)} bin ${pick(BAPA)}`;
    return chance(opts?.arwahChance ?? 0) ? `${n} (arwah)` : n;
  };
  const phone = () => `01${between(0, 9)}${between(1000000, 9999999)}`;
  const emailOf = (name: string) =>
    `${name.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '')}.${between(10, 99)}@contoh.my`;

  // ---------- koperasi + members ----------
  const memberCounts: Record<string, number> = { kop_kgs: 180, kop_kkj: 120, kop_kjm: 150, kop_kpp: 60 };
  const koperasi = SEED_KOPERASI.map((k) => ({ ...k, memberCount: memberCounts[k.id] }));
  const members: Member[] = [];
  for (const k of koperasi) {
    const prefix = k.id.slice(4).toUpperCase();
    for (let i = 0; i < k.memberCount; i++) {
      let name = personName();
      let ic = `${between(65, 98)}${String(between(1, 12)).padStart(2, '0')}${String(between(1, 28)).padStart(2, '0')}-${String(between(1, 14)).padStart(2, '0')}-${between(5000, 6999)}`;
      let memberNo = `${prefix}-${String(100 + i).padStart(5, '0')}`;
      let email = emailOf(name);
      let ph = phone();
      if (k.id === 'kop_kgs' && i === 23) {
        name = 'Siti Aminah binti Omar';
        ic = '850312-10-5524';
        memberNo = 'KGS-00123';
        email = 'siti.aminah@contoh.my';
        ph = '0123456789';
      }
      members.push({ id: `mem_${prefix}_${i}`, name, ic, memberNo, koperasiId: k.id, email, phone: ph, verified: i % 9 !== 0 });
    }
  }

  // ---------- links ----------
  const organisers = SEED_ORGANISERS.map((o) => ({ ...o }));
  const programmes = SEED_PROGRAMMES.map((p) => ({ ...p }));
  const shareLinks: ShareLink[] = [];
  for (const o of organisers.filter((x) => x.status === 'approved' && x.type !== 'angkasa')) {
    shareLinks.push({
      id: `lnk_${o.id}`,
      ownerType: 'organiser',
      ownerId: o.id,
      organiserId: o.id,
      label: `Halaman ${o.shortName}`,
      path: `/o/${o.slug}?l=lnk_${o.id}`,
      clicks: between(300, 1400),
      createdAt: o.createdAt,
    });
  }
  for (const p of programmes.filter((x) => x.status === 'live')) {
    if (p.stream !== 'angkasa')
      shareLinks.push({
        id: `lnk_${p.id}`,
        ownerType: 'programme',
        ownerId: p.id,
        organiserId: p.organiserId,
        programmeId: p.id,
        label: p.title,
        path: `/p/${p.slug}?l=lnk_${p.id}`,
        clicks: between(400, 2200),
        createdAt: p.createdAt,
      });
  }
  for (const k of koperasi)
    shareLinks.push({
      id: `lnk_${k.id}`,
      ownerType: 'koperasi',
      ownerId: k.id,
      organiserId: 'org_angkasa',
      programmeId: 'prg_angkasa',
      label: k.shortName,
      path: `/k/${k.slug}`,
      clicks: between(200, 900),
      createdAt: '2026-07-01T09:00:00+08:00',
    });
  for (const a of SEED_AGENTS.filter((x) => x.status !== 'pending')) {
    for (const l of a.organiserLinks.filter((x) => x.status === 'approved')) {
      for (const p of programmes.filter((x) => x.organiserId === l.organiserId && x.status === 'live')) {
        shareLinks.push({
          id: `lnk_${a.code}_${p.id}`,
          ownerType: 'agent',
          ownerId: a.code,
          organiserId: p.organiserId,
          programmeId: p.id,
          label: `${p.title} · ${a.code}`,
          path: `/p/${p.slug}?ref=${a.code}`,
          clicks: between(40, 380),
          createdAt: a.createdAt,
        });
      }
    }
  }

  // ---------- bookings ----------
  const plan: Record<string, number> = {
    prg_kh: 28,
    prg_tz: 14,
    prg_bd: 18,
    prg_pkh: 10,
    prg_falah: 16,
    prg_rahman: 10,
    prg_gombak: 8,
    prg_angkasa: 46,
  };
  type Draft = Omit<Booking, 'ref'> & { method: Transaction['method']; bank?: string };
  const drafts: Draft[] = [];
  const kgsMembers = members.filter((m) => m.koperasiId === 'kop_kgs' && m.name !== 'Siti Aminah binti Omar');
  let angkasaIdx = 0;
  let arrearsLeft = 6;

  for (const p of programmes) {
    const n = plan[p.id];
    if (!n) continue;
    const agentsFor = SEED_AGENTS.filter(
      (a) => a.status !== 'pending' && a.organiserLinks.some((l) => l.organiserId === p.organiserId && l.status === 'approved'),
    );
    const open = new Date(p.openDate).getTime();
    for (let i = 0; i < n; i++) {
      // skew towards recent
      const t = Math.pow(rand(), 0.7);
      let created = new Date(open + t * (SEED_NOW.getTime() - open - 3600_000));
      const pkgRoll = rand();
      const pkg =
        p.packages.length === 1
          ? p.packages[0]
          : pkgRoll < 0.7
            ? p.packages[0]
            : pkgRoll < 0.9 || !p.packages[2]
              ? p.packages.find((x) => x.type === 'kambing') ?? p.packages[0]
              : p.packages.find((x) => x.type === 'seekor_lembu') ?? p.packages[0];
      const unitsRoll = rand();
      const units =
        pkg.type === 'seekor_lembu' ? 1 : pkg.type === 'kambing' ? (unitsRoll < 0.85 ? 1 : 2) : unitsRoll < 0.5 ? 1 : unitsRoll < 0.75 ? 2 : unitsRoll < 0.88 ? 3 : unitsRoll < 0.95 ? 4 : 5;
      const shares = pkg.type === 'seekor_lembu' ? 7 : units;

      let payerName: string;
      let memberId: string | undefined;
      let koperasiId: string | undefined;
      let email: string;
      let ph: string;
      if (p.stream === 'angkasa') {
        const pool = angkasaIdx < 30 ? kgsMembers : members.filter((m) => m.koperasiId !== 'kop_kgs');
        const m = pool[(angkasaIdx * 7) % pool.length];
        angkasaIdx++;
        payerName = m.name;
        memberId = m.id;
        koperasiId = m.koperasiId;
        email = m.email;
        ph = m.phone;
      } else {
        payerName = personName();
        email = emailOf(payerName);
        ph = phone();
      }
      const names = Array.from({ length: shares }, (_, j) =>
        j === 0 && chance(0.6) ? payerName : personName({ arwahChance: 0.12 }),
      );

      let source: BookingSource = 'direct';
      let agentCode: string | undefined;
      let linkId: string | undefined;
      const sRoll = rand();
      if (p.stream === 'angkasa') {
        if (sRoll < 0.6) {
          source = 'koperasi_link';
          linkId = `lnk_${koperasiId}`;
        }
      } else if (sRoll < 0.28 && agentsFor.length) {
        const ag = pick(agentsFor);
        // suspended agent only before suspension date
        if (ag.status === 'suspended' && created.getTime() > new Date('2026-11-15').getTime()) {
          source = 'direct';
        } else {
          source = 'agent_link';
          agentCode = ag.code;
          linkId = `lnk_${ag.code}_${p.id}`;
        }
      } else if (sRoll < 0.5) {
        source = 'organiser_link';
        linkId = chance(0.7) ? `lnk_${p.id}` : `lnk_${p.organiserId}`;
      }

      const total = pkg.price * units;
      const sRoll2 = rand();
      let status: Booking['status'] = 'dibayar';
      let planKind: Booking['plan'] = 'full';
      let instalment: Booking['instalment'];
      if (p.stream === 'angkasa' && i < 40) {
        planKind = 'instalment';
        const fits = [10, 6, 3].filter((m) => monthsFit(m, created, p));
        const months = fits.length ? fits[Math.floor(rand() * fits.length)] : 3;
        if (!fits.length) created = new Date('2026-11-02T10:00:00+08:00');
        const method = chance(0.35) ? 'Potongan gaji (BPA)' : 'DuitNow AutoDebit';
        instalment = buildInstalment(total, months, created, method);
        let overdueSet = false;
        for (const it of instalment.schedule) {
          const due = new Date(it.due);
          if (due.getTime() <= SEED_NOW.getTime()) {
            const isLast = instalment.schedule.filter((x) => new Date(x.due).getTime() <= SEED_NOW.getTime()).at(-1) === it;
            if (isLast && it.no > 1 && arrearsLeft > 0 && i % 5 === 2 && !overdueSet) {
              overdueSet = true;
              arrearsLeft--;
              continue; // leave unpaid → tertunggak
            }
            it.paidAt = addHours(due, between(0, 30)).toISOString();
          }
        }
        status = 'ansuran_aktif';
      } else if (sRoll2 < 0.05) {
        status = 'dibatalkan';
      } else if (sRoll2 < 0.11) {
        status = 'tamat_tempoh';
      } else if (sRoll2 < 0.135) {
        status = 'menunggu_bayaran';
        created = addHours(SEED_NOW, -between(2, 30));
      }

      const method: Transaction['method'] =
        planKind === 'instalment'
          ? instalment!.method === 'Potongan gaji (BPA)'
            ? 'bpa'
            : 'duitnow'
          : chance(0.75)
            ? 'fpx'
            : 'card';
      const meat = p.meatOption ? (chance(0.5) ? 'ambil_1_3' : 'agih_semua') : undefined;
      drafts.push({
        token: token(6, rand),
        programmeId: p.id,
        packageId: pkg.id,
        units,
        names,
        payer: { name: payerName, phone: ph, email },
        memberId,
        koperasiId,
        source,
        agentCode,
        linkId,
        cameVia: source === 'agent_link' ? 'Ejen' : source === 'koperasi_link' ? 'Koperasi' : p.stream === 'komuniti' ? pick(['Masjid', 'Orang awam']) : 'Orang awam',
        plan: planKind,
        instalment,
        meatOption: meat,
        pickupSlot: meat === 'ambil_1_3' ? p.pickupSlots?.[0] : undefined,
        status,
        allocations: [],
        createdAt: created.toISOString(),
        paidAt: status === 'dibayar' || status === 'ansuran_aktif' ? addHours(created, 0.1).toISOString() : undefined,
        expiresAt: addHours(created, 48).toISOString(),
        history: [],
        total,
        method,
        bank: method === 'fpx' ? pick(BANKS) : undefined,
      });
    }
  }

  // refund demo: one paid booking in Kemboja
  const refundDraft = drafts.find((d) => d.programmeId === 'prg_kh' && d.status === 'dibayar' && d.source === 'direct');

  drafts.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  let seq = 100;
  const bookings: Booking[] = [];
  let animals: Animal[] = [];
  const transactions: Transaction[] = [];
  const refundToken = refundDraft;

  for (const d of drafts) {
    seq++;
    const { method, bank, ...rest } = d;
    const b: Booking = { ...rest, ref: bookingRef(seq) };
    const p = programmes.find((x) => x.id === b.programmeId)!;
    const pkg = p.packages.find((x) => x.id === b.packageId)!;
    b.history.push({ status: 'menunggu_bayaran', label: 'Tempahan dibuat', at: b.createdAt, by: b.agentCode ? `Ejen ${b.agentCode}` : 'Pembayar' });
    if (b.status === 'dibayar' || b.status === 'ansuran_aktif') {
      const res = allocate(animals, bookings, p, pkg, b, b.paidAt!);
      animals = res.animals;
      b.allocations = res.allocations;
      b.history.push({
        status: b.status,
        label: b.plan === 'instalment' ? 'Ansuran pertama diterima' : 'Bayaran diterima',
        at: b.paidAt!,
        by: 'Gerbang pembayaran',
      });
      const tags = [...new Set(b.allocations.map((a) => a.tag))].join(', ');
      b.history.push({ status: 'diagih', label: `Diagih ke haiwan ${tags}`, at: b.paidAt!, by: 'Sistem' });
      if (b.plan === 'instalment' && b.instalment) {
        for (const it of b.instalment.schedule.filter((x) => x.paidAt)) {
          transactions.push({
            id: `tx_${b.ref}_${it.no}`,
            bookingRef: b.ref,
            instalmentNo: it.no,
            gross: it.amount,
            method,
            paidAt: it.paidAt!,
            settlement: 'belum',
          });
        }
      } else {
        transactions.push({ id: `tx_${b.ref}`, bookingRef: b.ref, gross: b.total, method, bank, paidAt: b.paidAt!, settlement: 'belum' });
      }
    } else if (b.status === 'dibatalkan') {
      b.history.push({ status: 'dibatalkan', label: 'Dibatalkan oleh pembayar', at: addHours(b.createdAt, 3).toISOString(), by: 'Pembayar' });
    } else if (b.status === 'tamat_tempoh') {
      b.history.push({ status: 'tamat_tempoh', label: 'Pautan bayaran tamat tempoh (48 jam)', at: b.expiresAt, by: 'Sistem' });
    }
    bookings.push(b);
  }
  if (refundToken) {
    const b = bookings.find((x) => x.token === refundToken.token);
    if (b) {
      b.status = 'dipulangkan';
      const freed = b.allocations.map((a) => a.tag);
      b.allocations = [];
      const re = reopenAnimals(animals, freed, addDays(b.paidAt!, 2).toISOString(), 'Sistem');
      animals.splice(0, animals.length, ...re);
      b.history.push({ status: 'dipulangkan', label: 'Bayaran dipulangkan (permintaan peserta)', at: addDays(b.paidAt!, 2).toISOString(), by: 'Penganjur' });
      const tx = transactions.find((t) => t.bookingRef === b.ref);
      if (tx) tx.refunded = true;
    }
  }

  // ---- past season (1447H) for "Tempahan saya" + "Tempah semula" ----
  const past: Programme = {
    ...programmes.find((x) => x.id === 'prg_kh')!,
    id: 'prg_kh_1447',
    title: 'Qurban Kemboja 1447H',
    slug: 'kemboja-2026',
    status: 'closed',
    openDate: '2025-10-01T00:00:00+08:00',
    closeDate: '2026-05-15T23:59:00+08:00',
    slaughterDates: ['2026-05-27T08:00:00+07:00'],
    createdAt: '2025-09-20T10:00:00+08:00',
  };
  programmes.push(past);
  seq++;
  const siti: Booking = {
    ref: bookingRef(seq),
    token: 'sa7m2q',
    programmeId: past.id,
    packageId: 'pkg_kh_b',
    units: 3,
    names: ['Siti Aminah binti Omar', 'Omar bin Yusof (arwah)', 'Nur Aisyah binti Kamal'],
    payer: { name: 'Siti Aminah binti Omar', phone: '0123456789', email: 'siti.aminah@contoh.my' },
    source: 'direct',
    cameVia: 'Orang awam',
    plan: 'full',
    status: 'dibayar',
    allocations: [],
    createdAt: '2026-04-10T21:00:00+08:00',
    paidAt: '2026-04-10T21:04:00+08:00',
    expiresAt: '2026-04-12T21:00:00+08:00',
    history: [
      { status: 'menunggu_bayaran', label: 'Tempahan dibuat', at: '2026-04-10T21:00:00+08:00', by: 'Pembayar' },
      { status: 'dibayar', label: 'Bayaran diterima', at: '2026-04-10T21:04:00+08:00', by: 'Gerbang pembayaran' },
    ],
    total: 1140,
  };
  {
    const res = allocate(animals, bookings, past, past.packages[0], siti, siti.paidAt!);
    animals = res.animals.map((a) =>
      a.programmeId === past.id
        ? {
            ...a,
            status: 'diagihkan' as const,
            slaughteredAt: '2026-05-27T08:30:00+07:00',
            media: [
              { id: `m_${a.tag}_v`, kind: 'video' as const, label: `Video sembelihan ${a.tag}`, uploaded: true, createdAt: '2026-05-27T09:00:00+07:00' },
              ...[1, 2, 3].map((n) => ({ id: `m_${a.tag}_p${n}`, kind: 'photo' as const, label: `Foto ${n} · ${a.tag}`, uploaded: true, createdAt: '2026-05-27T09:00:00+07:00' })),
            ],
            history: [...a.history, { status: 'disembelih', label: 'Disembelih', at: '2026-05-27T08:30:00+07:00', by: 'Pelaksana' }, { status: 'diagihkan', label: 'Daging diagihkan', at: '2026-05-27T14:00:00+07:00', by: 'Pelaksana' }],
          }
        : a,
    );
    siti.allocations = res.allocations;
    bookings.push(siti);
    transactions.push({ id: `tx_${siti.ref}`, bookingRef: siti.ref, gross: siti.total, method: 'fpx', bank: 'Maybank2u', paidAt: siti.paidAt!, settlement: 'diselesaikan', batchId: 'set_org_yig_1' });
  }

  // ---- a guaranteed demo: agent-generated payment link that has expired ----
  seq++;
  const expiredRef = bookingRef(seq);
  bookings.push({
    ref: expiredRef,
    token: 'x9tmp2',
    programmeId: 'prg_kh',
    packageId: 'pkg_kh_b',
    units: 1,
    names: ['Rosnah binti Ahmad'],
    payer: { name: 'Rosnah binti Ahmad', phone: '0137789021', email: 'rosnah.21@contoh.my' },
    source: 'agent_link',
    agentCode: 'AMIN',
    linkId: 'lnk_AMIN_prg_kh',
    cameVia: 'Ejen',
    plan: 'full',
    status: 'tamat_tempoh',
    allocations: [],
    createdAt: '2026-12-09T20:15:00+08:00',
    expiresAt: '2026-12-11T20:15:00+08:00',
    createdBy: 'AMIN',
    history: [
      { status: 'menunggu_bayaran', label: 'Pautan bayaran dijana oleh ejen AMIN', at: '2026-12-09T20:15:00+08:00', by: 'Ejen AMIN' },
      { status: 'tamat_tempoh', label: 'Pautan bayaran tamat tempoh (48 jam)', at: '2026-12-11T20:15:00+08:00', by: 'Sistem' },
    ],
    total: 380,
  });

  // ---------- animal statuses (simulated progress) ----------
  const progress = (pid: string, toDistributed: number, toSlaughtered: number, date: string) => {
    const full = animals.filter((a) => a.programmeId === pid && a.status === 'sedia');
    full.slice(0, toDistributed + toSlaughtered).forEach((a, idx) => {
      const i = animals.findIndex((x) => x.tag === a.tag);
      const slaughterAt = date;
      const media = [
        { id: `m_${a.tag}_v`, kind: 'video' as const, label: `Video sembelihan ${a.tag}`, uploaded: true, createdAt: slaughterAt },
        ...[1, 2, 3].map((n) => ({ id: `m_${a.tag}_p${n}`, kind: 'photo' as const, label: `Foto ${n} · ${a.tag}`, uploaded: true, createdAt: slaughterAt })),
      ];
      const history = [
        ...a.history,
        { status: 'disembelih', label: 'Disembelih', at: slaughterAt, by: 'Pelaksana' },
      ];
      if (idx < toDistributed) history.push({ status: 'diagihkan', label: 'Daging diagihkan', at: addHours(slaughterAt, 5).toISOString(), by: 'Pelaksana' });
      animals[i] = { ...a, status: idx < toDistributed ? 'diagihkan' : 'disembelih', media, history, slaughteredAt: slaughterAt };
    });
  };
  progress('prg_tz', 3, 1, '2026-12-01T08:30:00+03:00');
  progress('prg_bd', 2, 1, '2026-12-03T08:00:00+06:00');
  progress('prg_falah', 1, 1, '2026-12-06T08:00:00+08:00');
  // Kemboja: leave for the live demo; make sure there's at least one "sedia"

  // ---------- distribution reports ----------
  const tagsOf = (pid: string, st: Animal['status']) => animals.filter((a) => a.programmeId === pid && a.status === st).map((a) => a.tag);
  const reports: DistributionReport[] = [
    { id: 'rep_1', programmeId: 'prg_tz', location: 'Kijiji cha Mwera, Pangani', date: '2026-12-01T14:00:00+03:00', families: 240, packs: 260, animalTags: tagsOf('prg_tz', 'diagihkan').slice(0, 2), photos: 5, submittedBy: 'imp_tz', queued: false, createdAt: '2026-12-01T18:00:00+03:00', notes: 'Agihan lancar, dibantu imam kampung.' },
    { id: 'rep_2', programmeId: 'prg_tz', location: 'Kijiji cha Kwakibuyu, Muheza', date: '2026-12-02T10:00:00+03:00', families: 130, packs: 140, animalTags: tagsOf('prg_tz', 'diagihkan').slice(2), photos: 4, submittedBy: 'imp_tz', queued: false, createdAt: '2026-12-02T16:00:00+03:00' },
    { id: 'rep_3', programmeId: 'prg_bd', location: 'Kampung Dowarabazar, Sunamganj', date: '2026-12-03T13:00:00+06:00', families: 310, packs: 320, animalTags: tagsOf('prg_bd', 'diagihkan'), photos: 5, submittedBy: 'imp_bd', queued: false, createdAt: '2026-12-03T19:00:00+06:00' },
    { id: 'rep_0', programmeId: 'prg_kh_1447', location: 'Kampung Chraoy Changvar, Kampong Cham', date: '2026-05-27T14:00:00+07:00', families: 210, packs: 230, animalTags: tagsOf('prg_kh_1447', 'diagihkan'), photos: 4, submittedBy: 'imp_kh', queued: false, createdAt: '2026-05-27T19:00:00+07:00' },
    { id: 'rep_4', programmeId: 'prg_falah', location: 'Qariah Seksyen 7 & Rumah Kebajikan Seri Kasih', date: '2026-12-06T15:00:00+08:00', families: 85, packs: 90, animalTags: tagsOf('prg_falah', 'diagihkan'), photos: 3, submittedBy: 'imp_falah', queued: false, createdAt: '2026-12-06T20:00:00+08:00' },
  ];

  // ---------- settlements ----------
  const settlements: Settlement[] = [];
  const orgOfBooking = (ref: string) => programmes.find((p) => p.id === bookings.find((b) => b.ref === ref)?.programmeId)?.organiserId;
  for (const o of organisers.filter((x) => x.status === 'approved')) {
    const s1: Settlement = { id: `set_${o.id}_1`, organiserId: o.id, period: 'Sehingga 31 Okt 2026', from: '2026-07-01T00:00:00+08:00', to: '2026-10-31T23:59:59+08:00', status: 'dibayar', paidAt: '2026-11-07T11:00:00+08:00' };
    const s2: Settlement = { id: `set_${o.id}_2`, organiserId: o.id, period: 'November 2026', from: '2026-11-01T00:00:00+08:00', to: '2026-11-30T23:59:59+08:00', status: 'diproses' };
    settlements.push(s1, s2);
    for (const tx of transactions) {
      if (orgOfBooking(tx.bookingRef) !== o.id) continue;
      const t = new Date(tx.paidAt).getTime();
      if (t <= new Date(s1.to).getTime()) {
        tx.batchId = s1.id;
        tx.settlement = 'diselesaikan';
      } else if (t <= new Date(s2.to).getTime()) {
        tx.batchId = s2.id;
      }
    }
  }

  const complaints: Complaint[] = [
    { id: 'cmp_1', type: 'ejen_palsu', subject: 'Ejen minta bayar ke akaun peribadi', detail: 'Seorang yang mengaku ejen FAIZ meminta saya pindahkan RM 760 ke akaun peribadinya untuk 2 bahagian Kemboja.', agentCode: 'FAIZ', reporterPhone: '012-7XX 4410', status: 'disiasat', createdAt: '2026-11-14T21:10:00+08:00' },
    { id: 'cmp_2', type: 'bayaran', subject: 'Bayaran FPX ditolak tetapi status masih menunggu', detail: 'Akaun bank sudah ditolak tetapi resit belum diterima. (Selesai: bayaran disahkan selepas 2 jam.)', reporterPhone: '019-3XX 1180', status: 'selesai', createdAt: '2026-11-28T09:40:00+08:00' },
  ];

  // commission already paid out to agents (Oct settlement)
  const agents = SEED_AGENTS.map((a) => ({ ...a }));

  return {
    organisers,
    koperasi,
    members,
    programmes,
    animals,
    agents,
    shareLinks,
    bookings,
    transactions,
    settlements,
    reports,
    complaints,
    implementers: SEED_IMPLEMENTERS.map((x) => ({ ...x })),
    fees: JSON.parse(JSON.stringify(DEFAULT_FEES)),
    platform: {
      brandName: BRAND_NAME,
      whatsapp: WHATSAPP_NUMBER,
      antiScam: antiScamText(),
      paymentLinkHours: 48,
      otpLength: 6,
      otpValidityMin: 5,
    },
    uploadQueue: [],
    bookingSeq: seq,
  };
}

