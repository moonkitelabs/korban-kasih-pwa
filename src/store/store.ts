import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { buildSeed, type SeedData } from '@/data/seed';
import type {
  Agent,
  AnimalStatus,
  Attribution,
  Booking,
  Complaint,
  DistributionReport,
  FeeAmount,
  FeeSettings,
  Implementer,
  InstalmentPlan,
  Koperasi,
  Organiser,
  Persona,
  PlatformSettings,
  Programme,
  ShareLink,
  Transaction,
} from '@/data/types';
import { allocate, effectiveStatus, reopenAnimals } from '@/lib/booking';
import { addHours, nowIso } from '@/lib/dates';
import { bookingRef, token, uid } from '@/lib/ids';
import { statusLabel } from '@/lib/labels';

export interface Toast {
  id: string;
  title: string;
  body?: string;
  tone?: 'ok' | 'bad' | 'info';
}

export interface NewBookingInput {
  programmeId: string;
  packageId: string;
  units: number;
  names: string[];
  payer: Booking['payer'];
  memberId?: string;
  koperasiId?: string;
  source: Booking['source'];
  agentCode?: string;
  linkId?: string;
  cameVia?: string;
  marketingConsent?: boolean;
  plan: Booking['plan'];
  instalment?: InstalmentPlan;
  meatOption?: Booking['meatOption'];
  pickupSlot?: string;
  createdBy?: string;
}

interface DemoState extends SeedData {
  persona: Persona;
  attribution?: Attribution;
  online: boolean;
  verifiedMemberId?: string;
  toasts: Toast[];
  extraPersonaOrgIds: string[];
  newAgentCode?: string;

  // demo
  setPersona: (p: Persona) => void;
  resetDemo: () => void;
  toast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: string) => void;

  // public
  setAttribution: (a: Omit<Attribution, 'at'> | undefined) => void;
  trackClick: (linkId: string) => void;
  setVerifiedMember: (id?: string) => void;
  createBooking: (input: NewBookingInput) => Booking;
  payBooking: (ref: string, opts: { method: Transaction['method']; bank?: string; instalmentNo?: number }) => void;
  markPending: (ref: string) => void;
  refundBooking: (ref: string, by: string) => void;
  addComplaint: (c: Omit<Complaint, 'id' | 'createdAt' | 'status'>) => void;
  updateComplaint: (id: string, status: Complaint['status']) => void;

  // organiser
  registerOrganiser: (o: Omit<Organiser, 'id' | 'createdAt' | 'status' | 'pastStats' | 'users'>) => string;
  updateOrganiser: (id: string, patch: Partial<Organiser>) => void;
  setOrganiserStatus: (id: string, status: Organiser['status'], reason?: string) => void;
  saveProgramme: (p: Programme) => void;
  setProgrammeStatus: (id: string, status: Programme['status'], reason?: string) => void;
  setAnimalStatus: (tag: string, status: AnimalStatus, by: string) => void;
  assignImplementer: (tags: string[], implementerId: string) => void;
  autoAllocate: (programmeId: string) => number;
  createShareLink: (l: Omit<ShareLink, 'id' | 'clicks' | 'createdAt' | 'path'> & { basePath: string }) => ShareLink;
  setAgentLink: (code: string, organiserId: string, status: 'approved' | 'rejected') => void;
  setAgentStatus: (code: string, status: Agent['status']) => void;
  registerAgent: (a: Omit<Agent, 'status' | 'createdAt' | 'commissionPaid'>) => void;
  inviteImplementer: (i: Omit<Implementer, 'id' | 'status'>) => void;

  // implementer
  setOnline: (v: boolean) => void;
  addMedia: (tag: string, kind: 'video' | 'photo') => void;
  submitReport: (r: Omit<DistributionReport, 'id' | 'queued' | 'createdAt'>) => void;
  tickUploads: () => void;

  // admin / angkasa
  setFees: (f: FeeSettings) => void;
  setOrgFeeOverride: (orgId: string, f: FeeAmount | null) => void;
  markSettlementPaid: (id: string) => void;
  setPlatform: (p: Partial<PlatformSettings>) => void;
  importMembers: (koperasiId: string, n: number) => void;
  addKoperasi: (k: Omit<Koperasi, 'id' | 'status' | 'memberCount'>) => void;
  approveKoperasi: (id: string) => void;
  remindArrears: (refs: string[]) => void;
}

const initial = () => ({
  ...buildSeed(),
  persona: { key: 'guest' } as Persona,
  attribution: undefined,
  online: true,
  verifiedMemberId: undefined,
  toasts: [] as Toast[],
  extraPersonaOrgIds: [] as string[],
  newAgentCode: undefined,
});

export const useStore = create<DemoState>()(
  persist(
    (set, get) => ({
      ...initial(),

      setPersona: (p) => set({ persona: p }),
      resetDemo: () => {
        localStorage.removeItem('qq-demo-store');
        set({ ...initial(), toasts: [{ id: uid('t'), title: 'Data demo telah diset semula', tone: 'ok' }] });
      },
      toast: (t) => {
        const id = uid('t');
        set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
        setTimeout(() => get().dismissToast(id), 3800);
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      setAttribution: (a) => set({ attribution: a ? { ...get().attribution, ...a, at: nowIso() } : undefined }),
      trackClick: (linkId) =>
        set((s) => ({ shareLinks: s.shareLinks.map((l) => (l.id === linkId ? { ...l, clicks: l.clicks + 1 } : l)) })),
      setVerifiedMember: (id) => set({ verifiedMemberId: id }),

      createBooking: (input) => {
        const s = get();
        const seq = s.bookingSeq + 1;
        const created = new Date();
        const p = s.programmes.find((x) => x.id === input.programmeId)!;
        const pkg = p.packages.find((x) => x.id === input.packageId)!;
        const total = pkg.price * input.units;
        const b: Booking = {
          ...input,
          ref: bookingRef(seq),
          token: token(6),
          status: 'menunggu_bayaran',
          allocations: [],
          createdAt: created.toISOString(),
          expiresAt: addHours(created, s.platform.paymentLinkHours).toISOString(),
          total,
          history: [
            {
              status: 'menunggu_bayaran',
              label: input.createdBy ? `Pautan bayaran dijana oleh ejen ${input.createdBy}` : 'Tempahan dibuat',
              at: created.toISOString(),
              by: input.createdBy ? `Ejen ${input.createdBy}` : 'Pembayar',
            },
          ],
        };
        set({ bookings: [...s.bookings, b], bookingSeq: seq });
        return b;
      },

      payBooking: (ref, opts) => {
        const s = get();
        const b = s.bookings.find((x) => x.ref === ref);
        if (!b) return;
        const p = s.programmes.find((x) => x.id === b.programmeId)!;
        const pkg = p.packages.find((x) => x.id === b.packageId)!;
        const at = nowIso();
        let animals = s.animals;
        let nb: Booking = { ...b, history: [...b.history] };
        const txs: Transaction[] = [];
        const firstPayment = b.status === 'menunggu_bayaran' || b.status === 'tamat_tempoh';

        if (b.plan === 'instalment' && b.instalment) {
          const no = opts.instalmentNo ?? b.instalment.schedule.find((i) => !i.paidAt)?.no ?? 1;
          const item = b.instalment.schedule.find((i) => i.no === no);
          if (!item || item.paidAt) return;
          nb.instalment = {
            ...b.instalment,
            schedule: b.instalment.schedule.map((i) => (i.no === no ? { ...i, paidAt: at } : i)),
          };
          txs.push({ id: uid('tx'), bookingRef: ref, instalmentNo: no, gross: item.amount, method: opts.method, bank: opts.bank, paidAt: at, settlement: 'belum' });
          nb.history.push({ status: 'ansuran', label: `Ansuran ${no}/${b.instalment.months} diterima`, at, by: 'Gerbang pembayaran' });
          if (firstPayment) nb.status = 'ansuran_aktif';
          if (nb.instalment.schedule.every((i) => i.paidAt)) {
            nb.status = 'dibayar';
            nb.history.push({ status: 'dibayar', label: 'Bayaran penuh selesai', at, by: 'Sistem' });
          }
        } else {
          if (!firstPayment) return;
          nb.status = 'dibayar';
          txs.push({ id: uid('tx'), bookingRef: ref, gross: b.total, method: opts.method, bank: opts.bank, paidAt: at, settlement: 'belum' });
          nb.history.push({ status: 'dibayar', label: 'Bayaran diterima', at, by: 'Gerbang pembayaran' });
        }
        if (firstPayment) {
          nb.paidAt = at;
          const res = allocate(animals, s.bookings, p, pkg, nb, at);
          animals = res.animals;
          nb.allocations = res.allocations;
          const tags = [...new Set(res.allocations.map((a) => a.tag))].join(', ');
          nb.history.push({ status: 'diagih', label: `Diagih ke haiwan ${tags}`, at, by: 'Sistem' });
        }
        set({
          bookings: s.bookings.map((x) => (x.ref === ref ? nb : x)),
          transactions: [...s.transactions, ...txs],
          animals,
        });
      },

      markPending: (ref) =>
        set((s) => ({
          bookings: s.bookings.map((b) =>
            b.ref === ref
              ? { ...b, history: [...b.history, { status: 'tertunda', label: 'Bayaran tertunda — menunggu pengesahan bank', at: nowIso(), by: 'Gerbang pembayaran' }] }
              : b,
          ),
        })),

      refundBooking: (ref, by) =>
        set((s) => ({
          animals: reopenAnimals(s.animals, s.bookings.find((b) => b.ref === ref)?.allocations.map((a) => a.tag) ?? [], nowIso(), by),
          bookings: s.bookings.map((b) =>
            b.ref === ref
              ? { ...b, status: 'dipulangkan', allocations: [], history: [...b.history, { status: 'dipulangkan', label: 'Bayaran dipulangkan — yuran & komisen diterbalikkan', at: nowIso(), by }] }
              : b,
          ),
          transactions: s.transactions.map((t) => (t.bookingRef === ref ? { ...t, refunded: true } : t)),
        })),

      addComplaint: (c) =>
        set((s) => ({ complaints: [{ ...c, id: uid('cmp'), status: 'baru', createdAt: nowIso() }, ...s.complaints] })),
      updateComplaint: (id, status) =>
        set((s) => ({ complaints: s.complaints.map((c) => (c.id === id ? { ...c, status } : c)) })),

      registerOrganiser: (o) => {
        const id = uid('org');
        const org: Organiser = {
          ...o,
          id,
          status: 'pending',
          createdAt: nowIso(),
          submittedAt: nowIso(),
          pastStats: { animals: 0, villages: 0, families: 0 },
          users: [{ name: o.contact.person, role: 'Pentadbir', email: o.contact.email }],
        };
        set((s) => ({ organisers: [...s.organisers, org], extraPersonaOrgIds: [...s.extraPersonaOrgIds, id] }));
        return id;
      },
      updateOrganiser: (id, patch) =>
        set((s) => ({ organisers: s.organisers.map((o) => (o.id === id ? { ...o, ...patch } : o)) })),
      setOrganiserStatus: (id, status, reason) =>
        set((s) => ({
          organisers: s.organisers.map((o) =>
            o.id === id
              ? {
                  ...o,
                  status,
                  rejectReason: reason,
                  documents: status === 'approved' ? o.documents.map((d) => ({ ...d, status: d.status === 'tiada' ? 'tiada' : 'disahkan' })) : o.documents,
                }
              : o,
          ),
        })),
      saveProgramme: (p) =>
        set((s) => ({
          programmes: s.programmes.some((x) => x.id === p.id) ? s.programmes.map((x) => (x.id === p.id ? p : x)) : [...s.programmes, p],
        })),
      setProgrammeStatus: (id, status, reason) =>
        set((s) => {
          const p = s.programmes.find((x) => x.id === id);
          const links: ShareLink[] =
            status === 'live' && p && !s.shareLinks.some((l) => l.ownerId === id)
              ? [
                  {
                    id: `lnk_${id}`,
                    ownerType: 'programme',
                    ownerId: id,
                    organiserId: p.organiserId,
                    programmeId: id,
                    label: p.title,
                    path: `/p/${p.slug}?l=lnk_${id}`,
                    clicks: 0,
                    createdAt: nowIso(),
                  },
                ]
              : [];
          return {
            programmes: s.programmes.map((x) =>
              x.id === id ? { ...x, status, rejectReason: reason, submittedAt: status === 'submitted' ? nowIso() : x.submittedAt } : x,
            ),
            shareLinks: [...s.shareLinks, ...links],
          };
        }),

      setAnimalStatus: (tag, status, by) =>
        set((s) => ({
          animals: s.animals.map((a) =>
            a.tag === tag
              ? {
                  ...a,
                  status,
                  slaughteredAt: status === 'disembelih' ? nowIso() : a.slaughteredAt,
                  history: [...a.history, { status, label: statusLabel(status), at: nowIso(), by }],
                }
              : a,
          ),
        })),
      assignImplementer: (tags, implementerId) =>
        set((s) => ({ animals: s.animals.map((a) => (tags.includes(a.tag) ? { ...a, implementerId } : a)) })),
      autoAllocate: (programmeId) => {
        const s = get();
        const p = s.programmes.find((x) => x.id === programmeId);
        if (!p) return 0;
        let animals = s.animals;
        let count = 0;
        const bookings = [...s.bookings];
        bookings.forEach((b, i) => {
          if (b.programmeId !== programmeId || b.allocations.length) return;
          const st = effectiveStatus(b);
          if (!['dibayar', 'ansuran_aktif', 'tertunggak'].includes(st)) return;
          const pkg = p.packages.find((x) => x.id === b.packageId)!;
          const res = allocate(animals, bookings, p, pkg, b, nowIso());
          animals = res.animals;
          bookings[i] = { ...b, allocations: res.allocations };
          count += res.allocations.length;
        });
        set({ animals, bookings });
        return count;
      },
      createShareLink: (l) => {
        const id = uid('lnk');
        const sep = l.basePath.includes('?') ? '&' : '?';
        const link: ShareLink = {
          id,
          ownerType: l.ownerType,
          ownerId: l.ownerId,
          organiserId: l.organiserId,
          programmeId: l.programmeId,
          label: l.label,
          path: `${l.basePath}${sep}l=${id}`,
          clicks: 0,
          createdAt: nowIso(),
        };
        set((s) => ({ shareLinks: [link, ...s.shareLinks] }));
        return link;
      },
      setAgentLink: (code, organiserId, status) =>
        set((s) => {
          const agents = s.agents.map((a) =>
            a.code === code
              ? {
                  ...a,
                  status: status === 'approved' && a.status === 'pending' && !a.platformLevel ? 'active' : a.status,
                  organiserLinks: a.organiserLinks.map((l) => (l.organiserId === organiserId ? { ...l, status } : l)),
                }
              : a,
          );
          const newLinks: ShareLink[] =
            status === 'approved'
              ? s.programmes
                  .filter((p) => p.organiserId === organiserId && p.status === 'live')
                  .filter((p) => !s.shareLinks.some((l) => l.id === `lnk_${code}_${p.id}`))
                  .map((p) => ({
                    id: `lnk_${code}_${p.id}`,
                    ownerType: 'agent' as const,
                    ownerId: code,
                    organiserId,
                    programmeId: p.id,
                    label: `${p.title} · ${code}`,
                    path: `/p/${p.slug}?ref=${code}`,
                    clicks: 0,
                    createdAt: nowIso(),
                  }))
              : [];
          return { agents, shareLinks: [...s.shareLinks, ...newLinks] };
        }),
      setAgentStatus: (code, status) =>
        set((s) => {
          const agent = s.agents.find((a) => a.code === code);
          const newLinks: ShareLink[] = [];
          if (status === 'active' && agent?.platformLevel) {
            for (const p of s.programmes.filter((x) => x.status === 'live' && x.stream !== 'angkasa')) {
              if (s.shareLinks.some((l) => l.id === `lnk_${code}_${p.id}`)) continue;
              newLinks.push({ id: `lnk_${code}_${p.id}`, ownerType: 'agent', ownerId: code, organiserId: p.organiserId, programmeId: p.id, label: `${p.title} · ${code}`, path: `/p/${p.slug}?ref=${code}`, clicks: 0, createdAt: nowIso() });
            }
          }
          return {
            agents: s.agents.map((a) =>
              a.code === code
                ? {
                    ...a,
                    status,
                    organiserLinks:
                      status === 'active' && a.platformLevel
                        ? [...new Set([...a.organiserLinks.map((l) => l.organiserId), ...newLinks.map((l) => l.organiserId!)])].map((oid) => ({ organiserId: oid, status: 'approved' as const }))
                        : a.organiserLinks,
                  }
                : a,
            ),
            shareLinks: [...s.shareLinks, ...newLinks],
          };
        }),
      registerAgent: (a) =>
        set((s) => {
          let code = a.code;
          let n = 2;
          while (s.agents.some((x) => x.code === code)) code = `${a.code}${n++}`;
          return { agents: [...s.agents, { ...a, code, status: 'pending', createdAt: nowIso(), commissionPaid: 0 }], newAgentCode: code };
        }),
      inviteImplementer: (i) => set((s) => ({ implementers: [...s.implementers, { ...i, id: uid('imp'), status: 'dijemput' }] })),

      setOnline: (v) =>
        set((s) => ({
          online: v,
          uploadQueue: v ? s.uploadQueue.map((q) => (q.state === 'waiting' ? { ...q, state: 'uploading' } : q)) : s.uploadQueue.map((q) => (q.state === 'uploading' ? { ...q, state: 'waiting' } : q)),
        })),
      addMedia: (tag, kind) =>
        set((s) => {
          const animal = s.animals.find((a) => a.tag === tag);
          if (!animal) return {};
          const n = animal.media.filter((m) => m.kind === kind).length + 1;
          const mediaId = uid('m');
          const label = kind === 'video' ? `Video sembelihan ${tag}${n > 1 ? ` (${n})` : ''}` : `Foto ${n} · ${tag}`;
          return {
            animals: s.animals.map((a) =>
              a.tag === tag ? { ...a, media: [...a.media, { id: mediaId, kind, label, uploaded: false, createdAt: nowIso() }] } : a,
            ),
            uploadQueue: [
              ...s.uploadQueue,
              {
                id: uid('q'),
                kind,
                label: kind === 'video' ? `VID_${tag}_${n}.mp4` : `IMG_${tag}_${n}.jpg`,
                tag,
                mediaId,
                progress: 0,
                state: s.online ? 'uploading' : 'waiting',
                createdAt: nowIso(),
              },
            ],
          };
        }),
      submitReport: (r) =>
        set((s) => {
          const id = uid('rep');
          return {
            reports: [...s.reports, { ...r, id, queued: true, createdAt: nowIso() }],
            uploadQueue: [
              ...s.uploadQueue,
              { id: uid('q'), kind: 'report', label: `Laporan agihan · ${r.location}`, reportId: id, progress: 0, state: s.online ? 'uploading' : 'waiting', createdAt: nowIso() },
            ],
          };
        }),
      tickUploads: () => {
        const s = get();
        if (!s.online) return;
        const active = s.uploadQueue.filter((q) => q.state === 'uploading');
        if (!active.length) return;
        const done: typeof active = [];
        const queue = s.uploadQueue.map((q) => {
          if (q.state !== 'uploading') return q;
          const step = q.kind === 'video' ? 9 : q.kind === 'report' ? 25 : 22;
          const progress = Math.min(100, q.progress + step);
          if (progress >= 100) {
            const nq = { ...q, progress: 100, state: 'done' as const };
            done.push(nq);
            return nq;
          }
          return { ...q, progress };
        });
        const mediaIds = new Set(done.map((d) => d.mediaId).filter(Boolean));
        const reportIds = new Set(done.map((d) => d.reportId).filter(Boolean));
        set({
          uploadQueue: queue,
          animals: mediaIds.size
            ? s.animals.map((a) => (a.media.some((m) => mediaIds.has(m.id)) ? { ...a, media: a.media.map((m) => (mediaIds.has(m.id) ? { ...m, uploaded: true } : m)) } : a))
            : s.animals,
          reports: reportIds.size
            ? s.reports.map((r) => (reportIds.has(r.id) ? { ...r, queued: false } : r))
            : s.reports,
        });
        if (reportIds.size) {
          // mark involved animals as distributed
          const reps = get().reports.filter((r) => reportIds.has(r.id));
          for (const r of reps)
            for (const t of r.animalTags) {
              const a = get().animals.find((x) => x.tag === t);
              if (a && a.status !== 'diagihkan') get().setAnimalStatus(t, 'diagihkan', 'Pelaksana');
            }
        }
      },

      setFees: (f) => set({ fees: f }),
      setOrgFeeOverride: (orgId, f) =>
        set((s) => ({ organisers: s.organisers.map((o) => (o.id === orgId ? { ...o, feeOverride: f } : o)) })),
      markSettlementPaid: (id) =>
        set((s) => ({
          settlements: s.settlements.map((x) => (x.id === id ? { ...x, status: 'dibayar', paidAt: nowIso() } : x)),
          transactions: s.transactions.map((t) => (t.batchId === id ? { ...t, settlement: 'diselesaikan' } : t)),
        })),
      setPlatform: (p) => set((s) => ({ platform: { ...s.platform, ...p } })),
      importMembers: (koperasiId, n) =>
        set((s) => ({ koperasi: s.koperasi.map((k) => (k.id === koperasiId ? { ...k, memberCount: k.memberCount + n } : k)) })),
      addKoperasi: (k) =>
        set((s) => ({ koperasi: [...s.koperasi, { ...k, id: uid('kop'), status: 'pending', memberCount: 0 }] })),
      approveKoperasi: (id) =>
        set((s) => ({ koperasi: s.koperasi.map((k) => (k.id === id ? { ...k, status: 'approved' } : k)) })),
      remindArrears: (refs) =>
        set((s) => ({
          bookings: s.bookings.map((b) =>
            refs.includes(b.ref)
              ? { ...b, history: [...b.history, { status: 'peringatan', label: 'E-mel peringatan ansuran tertunggak dihantar', at: nowIso(), by: 'Biro Angkasa' }] }
              : b,
          ),
        })),
    }),
    {
      name: 'qq-demo-store',
      version: 4,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => {
        const { toasts: _t, ...rest } = s;
        void _t;
        return rest;
      },
      migrate: () => initial() as unknown as DemoState,
    },
  ),
);

export const toast = (t: Omit<Toast, 'id'>) => useStore.getState().toast(t);
