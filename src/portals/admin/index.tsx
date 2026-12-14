import { useShallow } from 'zustand/react/shallow';
import { useMemo, useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import { AlertTriangle, BadgeCheck, Banknote, Building2, CheckCircle2, ClipboardCheck, Cog, FileText, Gauge, Layers, Link2, ListChecks, MessageSquareWarning, Percent, Receipt, Users, Wallet, XCircle } from 'lucide-react';
import { useStore, toast } from '@/store/store';
import { linkStats, programmeFill, totals, useTxRows, agentStats, type TxRow } from '@/store/selectors';
import { PersonaGate, PortalLayout, type NavItem } from '@/app/layouts';
import { Badge, Button, Card, CardHeader, EmptyState, Field, Input, Money, Notice, PageHeader, Select, Stat, StatusChip, Tabs, Textarea, cx } from '@/components/ui';
import { DataTable, FilterSelect, type Column } from '@/components/DataTable';
import { Drawer, Modal } from '@/components/overlays';
import { DonutChart, MoneyBarChart, MoneyLineChart } from '@/components/charts';
import { LedgerTable, SettlementTable } from '@/portals/shared/finance';
import { calcSplit, describeFee, sumSplits } from '@/lib/fees';
import { ORG_TYPE_LABEL, PKG_LABEL, SOURCE_LABEL, STREAM_LABEL } from '@/lib/labels';
import { fmtDate, fmtDateTime, monthKey, monthLabelFromKey } from '@/lib/dates';
import { num, rm, rmShort } from '@/lib/money';
import type { FeeAmount, FeeSettings, Organiser, Programme, Stream } from '@/data/types';

export default function AdminPortal() {
  const pendingOrgs = useStore((s) => s.organisers.filter((o) => o.status === 'pending').length);
  const pendingProgs = useStore((s) => s.programmes.filter((p) => p.status === 'submitted').length);
  const pendingAgents = useStore((s) => s.agents.filter((a) => a.status === 'pending').length);
  const newComplaints = useStore((s) => s.complaints.filter((c) => c.status === 'baru').length);
  const nav: NavItem[] = [
    { to: '/admin', label: 'Papan pemuka', icon: <Gauge />, end: true },
    { to: '/admin/kelulusan', label: 'Kelulusan', icon: <ClipboardCheck />, badge: pendingOrgs + pendingProgs + pendingAgents },
    { to: '/admin/penganjur', label: 'Penganjur', icon: <Building2 /> },
    { to: '/admin/program', label: 'Program', icon: <Layers /> },
    { to: '/admin/transaksi', label: 'Transaksi', icon: <Receipt /> },
    { to: '/admin/penyelesaian', label: 'Penyelesaian', icon: <Banknote /> },
    { to: '/admin/hasil', label: 'Hasil platform', icon: <Wallet /> },
    { to: '/admin/pautan', label: 'Pautan & atribusi', icon: <Link2 /> },
    { to: '/admin/ejen', label: 'Ejen', icon: <Users /> },
    { to: '/admin/yuran', label: 'Tetapan yuran', icon: <Percent /> },
    { to: '/admin/tetapan', label: 'Tetapan platform', icon: <Cog /> },
    { to: '/admin/aduan', label: 'Aduan', icon: <MessageSquareWarning />, badge: newComplaints },
  ];
  return (
    <PersonaGate want={['admin']}>
      <Routes>
        <Route element={<PortalLayout nav={nav} title="Pentadbir platform" subtitle="Pemilik aplikasi" accent="Pentadbir" />}>
          <Route index element={<Dashboard />} />
          <Route path="kelulusan" element={<Approvals />} />
          <Route path="penganjur" element={<Organisers />} />
          <Route path="program" element={<Programmes />} />
          <Route path="transaksi" element={<Transactions />} />
          <Route path="penyelesaian" element={<Settlements />} />
          <Route path="hasil" element={<Revenue />} />
          <Route path="pautan" element={<Links />} />
          <Route path="ejen" element={<Agents />} />
          <Route path="yuran" element={<FeeSettingsPage />} />
          <Route path="tetapan" element={<PlatformSettingsPage />} />
          <Route path="aduan" element={<Complaints />} />
          <Route path="*" element={<Dashboard />} />
        </Route>
      </Routes>
    </PersonaGate>
  );
}

/* ---------------- helpers ---------------- */
export function byMonth(rows: TxRow[], key: (r: TxRow) => string, value: (r: TxRow) => number) {
  const months = [...new Set(rows.map((r) => monthKey(r.tx.paidAt)))].sort();
  const keys = [...new Set(rows.map(key))];
  return {
    keys,
    data: months.map((m) => {
      const o: Record<string, string | number> = { label: monthLabelFromKey(m) };
      for (const k of keys) o[k] = Math.round(rows.filter((r) => monthKey(r.tx.paidAt) === m && key(r) === k).reduce((a, r) => a + value(r), 0) * 100) / 100;
      return o;
    }),
  };
}

/* ---------------- Dashboard ---------------- */
function Dashboard() {
  const rows = useTxRows();
  const organisers = useStore((s) => s.organisers);
  const programmes = useStore((s) => s.programmes);
  const agents = useStore((s) => s.agents);
  const navigate = useNavigate();
  const t = totals(rows);
  const pending = organisers.filter((o) => o.status === 'pending').length + programmes.filter((p) => p.status === 'submitted').length + agents.filter((a) => a.status === 'pending').length;
  const byStream = byMonth(rows, (r) => r.programme.stream, (r) => r.split.platformNet);
  const monthly = byMonth(rows, () => 'gross', (r) => r.split.gross);
  const pf = byMonth(rows, () => 'fee', (r) => r.split.platformNet);
  const lineData = monthly.data.map((d, i) => ({ label: d.label, gross: d.gross, fee: pf.data[i]?.fee ?? 0 }));
  const top = organisers
    .map((o) => {
      const r = rows.filter((x) => x.organiser.id === o.id);
      const s = sumSplits(r.map((x) => x.split));
      return { o, gross: s.gross, fee: s.platformNet, tx: r.length };
    })
    .filter((x) => x.tx)
    .sort((a, b) => b.gross - a.gross);

  return (
    <div>
      <PageHeader title="Papan pemuka platform" sub="Semua kutipan merentas penganjur, melalui halaman bayaran platform." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <div className="col-span-2"><Stat tone="brand" label="Jumlah kutipan kasar" value={rmShort(t.gross)} sub="semua penganjur" icon={<Wallet className="h-5 w-5" />} /></div>
        <div className="col-span-2"><Stat tone="gold" label="Yuran platform diperoleh" value={rm(t.platformNet)} sub="selepas komisen yang dibayar platform" icon={<Percent className="h-5 w-5" />} /></div>
        <Stat label="Transaksi" value={num(rows.filter((r) => !r.split.refunded).length)} />
        <Stat label="Kelulusan menunggu" value={pending} sub={<button className="font-semibold text-brand underline" onClick={() => navigate('/admin/kelulusan')}>Semak</button>} />
        <Stat label="Penganjur aktif" value={organisers.filter((o) => o.status === 'approved').length} />
        <Stat label="Program aktif" value={programmes.filter((p) => p.status === 'live').length} />
        <Stat label="Komisen ejen" value={rmShort(t.agent)} />
        <Stat label="Bersih ke penganjur" value={rmShort(t.net)} />
      </div>
      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Yuran platform mengikut aliran" sub="Bulanan" />
          <MoneyBarChart data={byStream.data} keys={byStream.keys.map((k) => ({ key: k, label: STREAM_LABEL[k as Stream] }))} stacked />
        </Card>
        <Card>
          <CardHeader title="Kutipan & yuran mengikut bulan" />
          <MoneyLineChart data={lineData} keys={[{ key: 'gross', label: 'Kutipan kasar' }, { key: 'fee', label: 'Yuran platform' }]} />
        </Card>
      </div>
      <Card className="mt-5" pad={false}>
        <div className="p-5 pb-0"><CardHeader title="Penganjur teratas" /></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="border-y border-line bg-soft/50 text-left text-xs uppercase tracking-wide text-ink-3">
              <tr><th className="px-5 py-2">Penganjur</th><th className="px-3 py-2">Jenis</th><th className="px-3 py-2 text-right">Transaksi</th><th className="px-3 py-2 text-right">Kasar</th><th className="px-5 py-2 text-right">Yuran platform</th></tr>
            </thead>
            <tbody>
              {top.map((x) => (
                <tr key={x.o.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3 font-medium">{x.o.name}</td>
                  <td className="px-3 py-3">{ORG_TYPE_LABEL[x.o.type]}</td>
                  <td className="px-3 py-3 text-right">{x.tx}</td>
                  <td className="px-3 py-3 text-right"><Money v={x.gross} /></td>
                  <td className="px-5 py-3 text-right"><Money v={x.fee} strong className="text-brand" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* ---------------- Approvals ---------------- */
function Approvals() {
  const [tab, setTab] = useState<'org' | 'prog' | 'agent'>('org');
  const organisers = useStore((s) => s.organisers);
  const programmes = useStore((s) => s.programmes);
  const agents = useStore((s) => s.agents);
  const pendingOrgs = organisers.filter((o) => o.status === 'pending');
  const pendingProgs = programmes.filter((p) => p.status === 'submitted');
  const pendingAgents = agents.filter((a) => a.status === 'pending');
  return (
    <div>
      <PageHeader title="Kelulusan" sub="Penganjur dan program hanya disiarkan di pasaran selepas diluluskan." />
      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-5 w-fit"
        items={[
          { value: 'org', label: 'Penganjur', count: pendingOrgs.length },
          { value: 'prog', label: 'Program', count: pendingProgs.length },
          { value: 'agent', label: 'Ejen platform', count: pendingAgents.length },
        ]}
      />
      {tab === 'org' && (pendingOrgs.length ? <div className="grid gap-4">{pendingOrgs.map((o) => <OrgApproval key={o.id} o={o} />)}</div> : <EmptyState title="Tiada permohonan penganjur" sub="Semua permohonan telah disemak." icon={<CheckCircle2 className="h-6 w-6" />} />)}
      {tab === 'prog' && (pendingProgs.length ? <div className="grid gap-4">{pendingProgs.map((p) => <ProgApproval key={p.id} p={p} />)}</div> : <EmptyState title="Tiada program menunggu" icon={<CheckCircle2 className="h-6 w-6" />} />)}
      {tab === 'agent' && (pendingAgents.length ? <div className="grid gap-4">{pendingAgents.map((a) => <AgentApproval key={a.code} code={a.code} />)}</div> : <EmptyState title="Tiada permohonan ejen" icon={<CheckCircle2 className="h-6 w-6" />} />)}
    </div>
  );
}

function RejectModal({ open, onClose, onConfirm, what }: { open: boolean; onClose: () => void; onConfirm: (reason: string) => void; what: string }) {
  const [reason, setReason] = useState('');
  return (
    <Modal open={open} onClose={onClose} title={`Tolak ${what}`} footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button variant="danger" disabled={reason.trim().length < 5} onClick={() => { onConfirm(reason); onClose(); }}>Tolak</Button></>}>
      <Field label="Sebab penolakan" htmlFor="rr" hint="Sebab ini akan dihantar kepada pemohon.">
        <Textarea id="rr" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="cth. Surat lantikan JAIS tidak jelas, sila muat naik semula." />
      </Field>
    </Modal>
  );
}

function OrgApproval({ o }: { o: Organiser }) {
  const setStatus = useStore((s) => s.setOrganiserStatus);
  const update = useStore((s) => s.updateOrganiser);
  const [doc, setDoc] = useState<string | null>(null);
  const [reject, setReject] = useState(false);
  const progs = useStore(useShallow((s) => s.programmes.filter((p) => p.organiserId === o.id && p.status === 'submitted')));
  const docSel = o.documents.find((d) => d.id === doc);
  const allChecked = o.documents.every((d) => d.status === 'disahkan');
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">{o.name}</h3>
            <StatusChip status={o.status} />
          </div>
          <p className="text-sm text-ink-3">{ORG_TYPE_LABEL[o.type]} · {o.regNo} · {o.state} · dihantar {fmtDateTime(o.submittedAt ?? o.createdAt)}</p>
          <p className="mt-1 text-sm">{o.contact.person} · {o.contact.phone} · {o.contact.email}</p>
          <p className="text-sm text-ink-3">Akaun penyelesaian: {o.bank.bankName} {o.bank.accountMasked}</p>
          {progs.length > 0 && <p className="mt-1 text-sm font-semibold text-warn">{progs.length} program menunggu kelulusan selepas penganjur diluluskan</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setReject(true)}><XCircle className="h-4 w-4" /> Tolak</Button>
          <Button
            onClick={() => {
              setStatus(o.id, 'approved');
              toast({ title: `${o.shortName} diluluskan`, body: progs.length ? 'Sekarang luluskan program di tab Program.' : 'Penganjur kini boleh menyiarkan program.' });
            }}
          >
            <BadgeCheck className="h-4 w-4" /> Luluskan penganjur
          </Button>
        </div>
      </div>
      <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="min-w-0">
          <p className="mb-2 text-sm font-semibold">Senarai semak dokumen</p>
          <ul className="space-y-2">
            {o.documents.map((d) => (
              <li key={d.id} className={cx('flex items-center gap-3 rounded-xl border p-2.5', doc === d.id ? 'border-brand bg-ok-bg/40' : 'border-line')}>
                <input
                  type="checkbox"
                  aria-label={`Sahkan ${d.name}`}
                  className="h-5 w-5 accent-[#1F5135]"
                  checked={d.status === 'disahkan'}
                  onChange={(e) => update(o.id, { documents: o.documents.map((x) => (x.id === d.id ? { ...x, status: e.target.checked ? 'disahkan' : 'menunggu' } : x)) })}
                />
                <button className="min-w-0 flex-1 text-left" onClick={() => setDoc(d.id)}>
                  <p className="text-sm font-medium">{d.name}</p>
                  <p className="truncate text-xs text-ink-3">{d.fileName ?? 'Tiada fail'}</p>
                </button>
                <StatusChip status={d.status} />
              </li>
            ))}
          </ul>
          {!allChecked && <p className="mt-2 text-xs text-ink-3">Tandakan setiap dokumen selepas disemak.</p>}
        </div>
        <div className="flex min-h-56 flex-col rounded-2xl border border-line bg-soft/40 p-3">
          {docSel ? (
            <>
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><FileText className="h-4 w-4" /> {docSel.fileName}</p>
              <div className="flex flex-1 flex-col gap-2 rounded-xl bg-white p-6 shadow-inner">
                <div className="h-3 w-1/2 rounded bg-soft" />
                <div className="h-2 w-full rounded bg-soft" />
                <div className="h-2 w-11/12 rounded bg-soft" />
                <div className="h-2 w-4/5 rounded bg-soft" />
                <div className="mt-3 h-2 w-full rounded bg-soft" />
                <div className="h-2 w-2/3 rounded bg-soft" />
                <p className="mt-auto text-center text-xs font-semibold uppercase tracking-wide text-ink-3">Dokumen placeholder · {docSel.name}</p>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-ink-3">Pilih dokumen untuk pratonton</div>
          )}
        </div>
      </div>
      <RejectModal open={reject} onClose={() => setReject(false)} what="penganjur" onConfirm={(r) => { setStatus(o.id, 'rejected', r); toast({ title: 'Permohonan ditolak', tone: 'bad' }); }} />
    </Card>
  );
}

function ProgApproval({ p }: { p: Programme }) {
  const org = useStore((s) => s.organisers.find((o) => o.id === p.organiserId))!;
  const setStatus = useStore((s) => s.setProgrammeStatus);
  const [reject, setReject] = useState(false);
  const orgOk = org.status === 'approved';
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold">{p.title}</h3><Badge tone="info">{STREAM_LABEL[p.stream]}</Badge></div>
          <p className="text-sm text-ink-3">{org.name} · {p.locationLabel} · dihantar {fmtDateTime(p.submittedAt)}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setReject(true)}><XCircle className="h-4 w-4" /> Tolak</Button>
          <Button disabled={!orgOk} onClick={() => { setStatus(p.id, 'live'); toast({ title: 'Program diluluskan & disiarkan', body: `${p.title} kini dipaparkan di pasaran.` }); }}>
            <CheckCircle2 className="h-4 w-4" /> Luluskan & siarkan
          </Button>
        </div>
      </div>
      {!orgOk && <Notice tone="warn" className="mt-3">Penganjur belum diluluskan. Luluskan penganjur dahulu di tab Penganjur.</Notice>}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-cream p-4 font-mono text-sm">
          <p className="mb-2 font-sans text-xs font-bold uppercase tracking-wide text-ink-3">Ringkasan perubahan</p>
          {(p.changes ?? ['Program baharu']).map((c) => (
            <p key={c} className="text-brand"><span className="select-none text-ink-3">+ </span>{c}</p>
          ))}
        </div>
        <div className="space-y-1 text-sm">
          {p.packages.map((x) => <p key={x.id} className="flex justify-between"><span>{PKG_LABEL[x.type]} · kuota {x.quota}</span><Money v={x.price} strong /></p>)}
          <p className="pt-2 text-ink-3">Dibuka {fmtDate(p.openDate)} – {fmtDate(p.closeDate)} · sembelihan {fmtDate(p.slaughterDates[0])}</p>
          <p className="text-ink-3">Bayaran: {p.paymentOptions.instalment ? `penuh / ansuran ${p.paymentOptions.months.join(', ')} bulan` : 'penuh'}</p>
          {p.meatOption && <p className="text-ink-3">Pilihan daging: agih semua / ambil 1/3</p>}
          <a className="inline-block pt-1 font-semibold text-brand hover:underline" href={`/p/${p.slug}`} target="_blank" rel="noreferrer">Pratonton halaman program</a>
        </div>
      </div>
      <RejectModal open={reject} onClose={() => setReject(false)} what="program" onConfirm={(r) => { setStatus(p.id, 'rejected', r); toast({ title: 'Program ditolak', tone: 'bad' }); }} />
    </Card>
  );
}

function AgentApproval({ code }: { code: string }) {
  const a = useStore((s) => s.agents.find((x) => x.code === code))!;
  const setStatus = useStore((s) => s.setAgentStatus);
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">{a.name} <span className="font-mono text-base text-brand">({a.code})</span></h3>
          <p className="text-sm text-ink-3">{a.phone} · No. KP {a.ic.slice(0, 6)}-XX-XXXX · {a.bank.bankName} {a.bank.accountMasked}</p>
          <p className="text-sm">{a.platformLevel ? 'Memohon sebagai ejen platform (semua penganjur)' : 'Ejen penganjur'} · dihantar {fmtDateTime(a.createdAt)}</p>
          <p className="mt-1 text-xs font-semibold text-ok">Akuan "tidak akan menerima tunai atau pindahan wang" telah ditandakan</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => { setStatus(a.code, 'suspended'); toast({ title: 'Permohonan ejen ditolak', tone: 'bad' }); }}>Tolak</Button>
          <Button onClick={() => { setStatus(a.code, 'active'); toast({ title: `Ejen ${a.code} diluluskan`, body: 'Pautan ejen dijana untuk semua program aktif.' }); }}>Luluskan ejen</Button>
        </div>
      </div>
    </Card>
  );
}

/* ---------------- Organisers ---------------- */
function Organisers() {
  const organisers = useStore((s) => s.organisers);
  const fees = useStore((s) => s.fees);
  const setStatus = useStore((s) => s.setOrganiserStatus);
  const rows = useTxRows();
  const [confirm, setConfirm] = useState<Organiser | null>(null);
  const gmv = (id: string) => rows.filter((r) => r.organiser.id === id).reduce((a, r) => a + r.split.gross, 0);
  const cols: Column<Organiser>[] = [
    { key: 'name', header: 'Penganjur', render: (o) => <div><p className="font-semibold">{o.name}</p><p className="text-xs text-ink-3">{o.regNo}</p></div>, sort: (o) => o.name },
    { key: 'type', header: 'Jenis', render: (o) => ORG_TYPE_LABEL[o.type] },
    { key: 'stream', header: 'Aliran', render: (o) => <div className="flex flex-wrap gap-1">{o.streams.map((s) => <Badge key={s}>{STREAM_LABEL[s]}</Badge>)}</div>, hideOnMobile: true },
    { key: 'gmv', header: 'GMV', align: 'right', render: (o) => <Money v={gmv(o.id)} />, sort: (o) => gmv(o.id) },
    { key: 'fee', header: 'Peraturan yuran', render: (o) => <span className="text-xs">{o.feeOverride ? `Khas: ${describeFee(o.feeOverride)}` : `Lalai: ${o.streams.map((s) => describeFee(fees.platform[s])).join(' / ')}`}</span> },
    { key: 'st', header: 'Status', render: (o) => <StatusChip status={o.status} />, sort: (o) => o.status },
    {
      key: 'act',
      header: '',
      align: 'right',
      render: (o) =>
        o.status === 'approved' ? (
          <Button size="sm" variant="ghost" className="text-bad" onClick={() => setConfirm(o)}>Gantung</Button>
        ) : o.status === 'suspended' ? (
          <Button size="sm" variant="outline" onClick={() => { setStatus(o.id, 'approved'); toast({ title: `${o.shortName} diaktifkan semula` }); }}>Aktifkan semula</Button>
        ) : null,
    },
  ];
  return (
    <div>
      <PageHeader title="Penganjur" sub="Semua penganjur berdaftar di platform." />
      <DataTable rows={organisers} columns={cols} rowKey={(o) => o.id} search={(o) => `${o.name} ${o.regNo}`} searchPlaceholder="Cari penganjur…" />
      <Modal open={!!confirm} onClose={() => setConfirm(null)} title="Gantung penganjur?" size="sm" footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>Batal</Button><Button variant="danger" onClick={() => { setStatus(confirm!.id, 'suspended'); toast({ title: `${confirm!.shortName} digantung`, body: 'Semua program disembunyikan dari pasaran.', tone: 'bad' }); setConfirm(null); }}>Gantung</Button></>}>
        <p className="text-sm text-ink-2">Semua program {confirm?.name} akan disembunyikan dari pasaran serta-merta. Tempahan sedia ada kekal.</p>
      </Modal>
    </div>
  );
}

/* ---------------- Programmes ---------------- */
function Programmes() {
  const programmes = useStore((s) => s.programmes);
  const organisers = useStore((s) => s.organisers);
  const bookings = useStore((s) => s.bookings);
  const [stream, setStream] = useState('');
  const [status, setStatus] = useState('');
  const list = programmes.filter((p) => (!stream || p.stream === stream) && (!status || p.status === status));
  const cols: Column<Programme>[] = [
    { key: 't', header: 'Program', render: (p) => <div><p className="font-semibold">{p.title}</p><p className="text-xs text-ink-3">{p.locationLabel}</p></div>, sort: (p) => p.title },
    { key: 'o', header: 'Penganjur', render: (p) => organisers.find((o) => o.id === p.organiserId)?.shortName, sort: (p) => p.organiserId },
    { key: 's', header: 'Aliran', render: (p) => <Badge>{STREAM_LABEL[p.stream]}</Badge> },
    { key: 'f', header: 'Kuota diisi', render: (p) => `${programmeFill(p, bookings).pct}%`, sort: (p) => programmeFill(p, bookings).pct, align: 'right' },
    { key: 'c', header: 'Tutup', render: (p) => fmtDate(p.closeDate), sort: (p) => p.closeDate, hideOnMobile: true },
    { key: 'st', header: 'Status', render: (p) => <StatusChip status={p.status} />, sort: (p) => p.status },
  ];
  return (
    <div>
      <PageHeader title="Program" sub="Semua program merentas penganjur." />
      <DataTable
        rows={list}
        columns={cols}
        rowKey={(p) => p.id}
        onRowClick={(p) => window.open(`/p/${p.slug}`, '_blank')}
        search={(p) => p.title}
        toolbar={
          <>
            <FilterSelect label="Aliran" value={stream} onChange={setStream} options={[{ value: '', label: 'Semua aliran' }, { value: 'luar_negara', label: 'Luar negara' }, { value: 'komuniti', label: 'Komuniti' }, { value: 'angkasa', label: 'ANGKASA' }]} />
            <FilterSelect label="Status" value={status} onChange={setStatus} options={[{ value: '', label: 'Semua status' }, { value: 'live', label: 'Aktif' }, { value: 'submitted', label: 'Menunggu kelulusan' }, { value: 'draft', label: 'Draf' }, { value: 'closed', label: 'Ditutup' }, { value: 'rejected', label: 'Ditolak' }]} />
          </>
        }
      />
    </div>
  );
}

/* ---------------- Transactions ---------------- */
function Transactions() {
  return (
    <div>
      <PageHeader title="Transaksi" sub="Lejar penuh merentas penganjur. Semua angka melalui kalkulator pembahagian yuran yang sama." />
      <LedgerTable showOrganiser exportName="transaksi-platform" />
    </div>
  );
}

function Settlements() {
  return (
    <div>
      <PageHeader title="Penyelesaian" sub="Kelompok penyelesaian kepada penganjur mengikut tempoh." />
      <SettlementTable admin />
    </div>
  );
}

/* ---------------- Revenue ---------------- */
function Revenue() {
  const rows = useTxRows();
  const fees = useStore((s) => s.fees);
  const organisers = useStore((s) => s.organisers);
  const t = totals(rows);
  const streams: Stream[] = ['luar_negara', 'komuniti', 'angkasa'];
  const byStream = streams.map((s) => ({ s, ...sumSplits(rows.filter((r) => r.programme.stream === s).map((r) => r.split)) }));
  const bm = byMonth(rows, (r) => r.programme.stream, (r) => r.split.platformNet);
  const byOrg = organisers
    .map((o) => ({ o, ...sumSplits(rows.filter((r) => r.organiser.id === o.id).map((r) => r.split)) }))
    .filter((x) => x.gross > 0)
    .sort((a, b) => b.platformNet - a.platformNet);
  return (
    <div>
      <PageHeader title="Hasil platform" sub="Yuran yang diperoleh pemilik aplikasi, mengikut aliran, penganjur dan tempoh." />
      <div className="grid gap-3 md:grid-cols-4">
        <Stat tone="brand" label="Jumlah yuran platform" value={rm(t.platformNet)} sub={`daripada ${rm(t.gross)} kasar`} />
        {byStream.map((x) => (
          <Stat key={x.s} label={STREAM_LABEL[x.s]} value={rm(x.platformNet)} sub={`Kadar ${describeFee(fees.platform[x.s])} · kasar ${rmShort(x.gross)}`} />
        ))}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Yuran platform mengikut bulan & aliran" />
          <MoneyBarChart data={bm.data} keys={bm.keys.map((k) => ({ key: k, label: STREAM_LABEL[k as Stream] }))} stacked height={300} />
        </Card>
        <Card>
          <CardHeader title="Pecahan mengikut aliran" />
          <DonutChart data={byStream.map((x) => ({ name: STREAM_LABEL[x.s], value: Math.round(x.platformNet * 100) / 100 }))} height={300} />
        </Card>
      </div>
      <Card className="mt-5" pad={false}>
        <div className="p-5 pb-0"><CardHeader title="Yuran mengikut penganjur" /></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-y border-line bg-soft/50 text-left text-xs uppercase tracking-wide text-ink-3">
              <tr><th className="px-5 py-2">Penganjur</th><th className="px-3 py-2 text-right">Kasar</th><th className="px-3 py-2 text-right">Yuran platform</th><th className="px-3 py-2 text-right">Komisen ejen</th><th className="px-5 py-2 text-right">Hasil bersih platform</th></tr>
            </thead>
            <tbody>
              {byOrg.map((x) => (
                <tr key={x.o.id} className="border-b border-line">
                  <td className="px-5 py-3 font-medium">{x.o.name}</td>
                  <td className="px-3 py-3 text-right"><Money v={x.gross} /></td>
                  <td className="px-3 py-3 text-right"><Money v={x.platform} /></td>
                  <td className="px-3 py-3 text-right"><Money v={x.agent} /></td>
                  <td className="px-5 py-3 text-right"><Money v={x.platformNet} strong className="text-brand" /></td>
                </tr>
              ))}
              <tr className="bg-soft/50 font-semibold">
                <td className="px-5 py-3">Jumlah</td>
                <td className="px-3 py-3 text-right"><Money v={t.gross} /></td>
                <td className="px-3 py-3 text-right"><Money v={t.platform} /></td>
                <td className="px-3 py-3 text-right"><Money v={t.agent} /></td>
                <td className="px-5 py-3 text-right text-brand"><Money v={t.platformNet} /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* ---------------- Links ---------------- */
function Links() {
  const links = useStore((s) => s.shareLinks);
  const bookings = useStore((s) => s.bookings);
  const organisers = useStore((s) => s.organisers);
  const rows = useTxRows();
  const data = useMemo(() => links.map((l) => ({ l, ...linkStats(l, bookings, rows) })).sort((a, b) => b.sales - a.sales), [links, bookings, rows]);
  const bySource = Object.entries(SOURCE_LABEL).map(([k, label]) => ({ name: label, value: Math.round(rows.filter((r) => r.booking.source === k).reduce((a, r) => a + r.split.gross, 0)) }));
  const TYPE: Record<string, string> = { organiser: 'Penganjur', programme: 'Program', koperasi: 'Koperasi', agent: 'Ejen' };
  return (
    <div>
      <PageHeader title="Pautan & atribusi" sub="Setiap penganjur, koperasi dan ejen berkongsi pautan sendiri. Jualan dikreditkan mengikut pautan." />
      <div className="grid gap-5 xl:grid-cols-[1fr_1.6fr]">
        <Card>
          <CardHeader title="Jualan mengikut sumber" />
          <DonutChart data={bySource} height={280} />
        </Card>
        <Card pad={false}>
          <div className="p-5 pb-0"><CardHeader title="Pautan teratas mengikut jualan" /></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead className="border-y border-line bg-soft/50 text-left text-xs uppercase tracking-wide text-ink-3">
                <tr><th className="px-5 py-2">Pautan</th><th className="px-3 py-2">Jenis</th><th className="px-3 py-2 text-right">Klik</th><th className="px-3 py-2 text-right">Tempahan</th><th className="px-5 py-2 text-right">Jualan</th></tr>
              </thead>
              <tbody>
                {data.slice(0, 12).map((x) => (
                  <tr key={x.l.id} className="border-b border-line">
                    <td className="px-5 py-2.5"><p className="font-medium">{x.l.label}</p><p className="text-xs text-ink-3">{organisers.find((o) => o.id === x.l.organiserId)?.shortName} · {x.l.path}</p></td>
                    <td className="px-3 py-2.5"><Badge>{TYPE[x.l.ownerType]}</Badge></td>
                    <td className="px-3 py-2.5 text-right">{num(x.l.clicks)}</td>
                    <td className="px-3 py-2.5 text-right">{x.bookings}</td>
                    <td className="px-5 py-2.5 text-right"><Money v={x.sales} strong /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ---------------- Agents ---------------- */
function Agents() {
  const agents = useStore((s) => s.agents);
  const organisers = useStore((s) => s.organisers);
  const bookings = useStore((s) => s.bookings);
  const setStatus = useStore((s) => s.setAgentStatus);
  const rows = useTxRows();
  type A = (typeof agents)[number];
  const cols: Column<A>[] = [
    { key: 'c', header: 'Ejen', render: (a) => <div><p className="font-semibold"><span className="font-mono text-brand">{a.code}</span> · {a.name}</p><p className="text-xs text-ink-3">{a.phone}</p></div>, sort: (a) => a.code },
    { key: 'o', header: 'Penganjur', render: (a) => <span className="text-xs">{a.platformLevel ? 'Platform · ' : ''}{a.organiserLinks.filter((l) => l.status === 'approved').map((l) => organisers.find((o) => o.id === l.organiserId)?.shortName).join(', ') || '—'}</span> },
    { key: 's', header: 'Jualan', align: 'right', render: (a) => <Money v={agentStats(a, rows, bookings).sales} />, sort: (a) => agentStats(a, rows, bookings).sales },
    { key: 'k', header: 'Komisen', align: 'right', render: (a) => <Money v={agentStats(a, rows, bookings).commission} />, sort: (a) => agentStats(a, rows, bookings).commission },
    { key: 'p', header: 'Dibayar', align: 'right', render: (a) => <Money v={agentStats(a, rows, bookings).paid} className="text-ink-3" /> },
    { key: 'st', header: 'Status', render: (a) => <StatusChip status={a.status} />, sort: (a) => a.status },
    {
      key: 'act',
      header: '',
      align: 'right',
      render: (a) =>
        a.status === 'active' ? (
          <Button size="sm" variant="ghost" className="text-bad" onClick={() => { setStatus(a.code, 'suspended'); toast({ title: `Ejen ${a.code} digantung`, tone: 'bad' }); }}>Gantung</Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => { setStatus(a.code, 'active'); toast({ title: `Ejen ${a.code} diaktifkan` }); }}>{a.status === 'pending' ? 'Luluskan' : 'Aktifkan'}</Button>
        ),
    },
  ];
  return (
    <div>
      <PageHeader title="Ejen" sub="Semua ejen berdaftar. Komisen dikira hanya atas transaksi berbayar." />
      <DataTable rows={agents} columns={cols} rowKey={(a) => a.code} search={(a) => `${a.code} ${a.name} ${a.phone}`} />
    </div>
  );
}

/* ---------------- Fee settings ---------------- */
function FeeInput({ v, onChange, label }: { v: FeeAmount; onChange: (f: FeeAmount) => void; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <Select aria-label={`${label} mod`} value={v.mode} onChange={(e) => onChange({ ...v, mode: e.target.value as FeeAmount['mode'] })} className="w-40">
        <option value="pct">Peratus (%)</option>
        <option value="fixed">RM / bahagian</option>
      </Select>
      <Input aria-label={label} type="number" step="0.1" min="0" value={v.value} onChange={(e) => onChange({ ...v, value: Number(e.target.value) })} className="w-28" />
    </div>
  );
}

function FeeSettingsPage() {
  const fees = useStore((s) => s.fees);
  const setFees = useStore((s) => s.setFees);
  const organisers = useStore(useShallow((s) => s.organisers.filter((o) => o.status === 'approved')));
  const setOverride = useStore((s) => s.setOrgFeeOverride);
  const rows = useTxRows();
  const [draft, setDraft] = useState<FeeSettings>(JSON.parse(JSON.stringify(fees)));
  const [ovOrg, setOvOrg] = useState('');
  const [ov, setOv] = useState<FeeAmount>({ mode: 'pct', value: 2.5 });
  const [exStream, setExStream] = useState<Stream>('angkasa');
  const [exAgent, setExAgent] = useState(true);
  const dirty = JSON.stringify(draft) !== JSON.stringify(fees);
  const preview = calcSplit({ gross: 1000, stream: exStream, method: 'fpx', shares: exStream === 'angkasa' ? 1 : 3, withAgent: exAgent, fees: draft });
  const t = totals(rows);
  const streams: Stream[] = ['luar_negara', 'komuniti', 'angkasa'];
  const angkasaFee = sumSplits(rows.filter((r) => r.programme.stream === 'angkasa').map((r) => r.split)).platform;
  return (
    <div>
      <PageHeader title="Tetapan yuran" sub="Perubahan dikira semula serta-merta pada semua angka demo." actions={dirty ? <><Button variant="ghost" onClick={() => setDraft(JSON.parse(JSON.stringify(fees)))}>Batal</Button><Button onClick={() => { setFees(draft); toast({ title: 'Tetapan yuran disimpan', body: 'Semua transaksi demo dikira semula.' }); }}>Simpan & kira semula</Button></> : undefined} />
      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Yuran platform mengikut aliran" sub="Ditolak daripada setiap bayaran sebelum penyelesaian kepada penganjur." />
            <div className="space-y-3">
              {streams.map((s) => (
                <div key={s} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cream p-3">
                  <span className="font-semibold">{STREAM_LABEL[s]}</span>
                  <FeeInput label={`Yuran ${STREAM_LABEL[s]}`} v={draft.platform[s]} onChange={(f) => setDraft({ ...draft, platform: { ...draft.platform, [s]: f } })} />
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader title="Komisen ejen (lalai)" />
            <div className="flex flex-wrap items-center gap-3">
              <FeeInput label="Komisen ejen" v={draft.agent} onChange={(f) => setDraft({ ...draft, agent: { ...draft.agent, ...f } })} />
              <Select aria-label="Pembayar komisen" value={draft.agent.payer} onChange={(e) => setDraft({ ...draft, agent: { ...draft.agent, payer: e.target.value as 'organiser' | 'platform' } })} className="w-56">
                <option value="organiser">Dibayar oleh penganjur</option>
                <option value="platform">Dibayar oleh platform</option>
              </Select>
            </div>
          </Card>
          <Card>
            <CardHeader title="Andaian caj gerbang pembayaran" />
            <div className="flex flex-wrap gap-4">
              <Field label="FPX (RM / transaksi)" htmlFor="fpx"><Input id="fpx" type="number" step="0.1" value={draft.gateway.fpxFixed} onChange={(e) => setDraft({ ...draft, gateway: { ...draft.gateway, fpxFixed: Number(e.target.value) } })} className="w-32" /></Field>
              <Field label="Kad (%)" htmlFor="card"><Input id="card" type="number" step="0.1" value={draft.gateway.cardPct} onChange={(e) => setDraft({ ...draft, gateway: { ...draft.gateway, cardPct: Number(e.target.value) } })} className="w-32" /></Field>
            </div>
          </Card>
          <Card>
            <CardHeader title="Yuran khas penganjur" sub="Mengatasi kadar aliran untuk penganjur tertentu." />
            <div className="flex flex-wrap items-end gap-3">
              <Field label="Penganjur" htmlFor="ovo">
                <Select id="ovo" value={ovOrg} onChange={(e) => setOvOrg(e.target.value)} className="w-64">
                  <option value="">Pilih penganjur</option>
                  {organisers.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </Select>
              </Field>
              <FeeInput label="Yuran khas" v={ov} onChange={setOv} />
              <Button variant="outline" disabled={!ovOrg} onClick={() => { setOverride(ovOrg, ov); toast({ title: 'Yuran khas disimpan' }); }}>Simpan</Button>
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              {organisers.filter((o) => o.feeOverride).map((o) => (
                <li key={o.id} className="flex items-center justify-between rounded-xl bg-cream px-3 py-2">
                  <span>{o.name}: <strong>{describeFee(o.feeOverride!)}</strong></span>
                  <button className="text-sm font-semibold text-bad hover:underline" onClick={() => setOverride(o.id, null)}>Buang</button>
                </li>
              ))}
              {!organisers.some((o) => o.feeOverride) && <li className="text-ink-3">Tiada yuran khas. Semua penganjur menggunakan kadar aliran.</li>}
            </ul>
          </Card>
        </div>
        <div className="space-y-5">
          <Card className="xl:sticky xl:top-6">
            <CardHeader title="Pratonton pembahagian" sub="Contoh bayaran RM 1,000 melalui FPX" />
            <div className="mb-3 flex flex-wrap gap-2">
              <Select aria-label="Aliran contoh" value={exStream} onChange={(e) => setExStream(e.target.value as Stream)} className="w-48">
                {streams.map((s) => <option key={s} value={s}>{STREAM_LABEL[s]}</option>)}
              </Select>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={exAgent} onChange={(e) => setExAgent(e.target.checked)} className="h-5 w-5 accent-[#1F5135]" /> Melalui ejen</label>
            </div>
            <table className="w-full text-sm">
              <tbody>
                <tr className="border-b border-line"><td className="py-2">Kasar</td><td className="tabular py-2 text-right font-semibold">{rm(preview.gross)}</td></tr>
                <tr className="border-b border-line"><td className="py-2 text-ink-3">− Caj gerbang</td><td className="tabular py-2 text-right">{rm(preview.gateway)}</td></tr>
                <tr className="border-b border-line"><td className="py-2 text-ink-3">− Yuran platform ({describeFee(draft.platform[exStream])})</td><td className="tabular py-2 text-right">{rm(preview.platform)}</td></tr>
                <tr className="border-b border-line"><td className="py-2 text-ink-3">− Komisen ejen {draft.agent.payer === 'platform' ? '(dibayar platform)' : ''}</td><td className="tabular py-2 text-right">{draft.agent.payer === 'organiser' ? rm(preview.agent) : rm(0)}</td></tr>
                <tr><td className="py-3 font-bold">= Bersih penganjur</td><td className="tabular py-3 text-right text-lg font-bold text-brand">{rm(preview.net)}</td></tr>
              </tbody>
            </table>
            <p className="mt-2 rounded-xl bg-[#FBF3E1] px-3 py-2 text-sm text-warn">Hasil bersih platform: <strong>{rm(preview.platformNet)}</strong>{exAgent ? ` · komisen ejen ${rm(preview.agent)}` : ''}</p>
          </Card>
          <Card>
            <CardHeader title="Angka semasa (tersimpan)" />
            <div className="space-y-1 text-sm">
              <p className="flex justify-between"><span className="text-ink-3">Yuran platform (semua)</span><Money v={t.platform} strong /></p>
              <p className="flex justify-between"><span className="text-ink-3">Yuran platform ANGKASA</span><Money v={angkasaFee} strong /></p>
              <p className="flex justify-between"><span className="text-ink-3">Hasil bersih platform</span><Money v={t.platformNet} strong className="text-brand" /></p>
            </div>
            {dirty && <p className="mt-3 text-xs font-semibold text-warn">Ada perubahan belum disimpan.</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Platform settings ---------------- */
function PlatformSettingsPage() {
  const platform = useStore((s) => s.platform);
  const setPlatform = useStore((s) => s.setPlatform);
  const [d, setD] = useState(platform);
  return (
    <div>
      <PageHeader title="Tetapan platform" actions={<Button onClick={() => { setPlatform(d); toast({ title: 'Tetapan disimpan' }); }}>Simpan</Button>} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-4">
          <Field label="Nama jenama" htmlFor="bn" hint="Nama lalai ditetapkan dalam src/brand.ts">
            <Input id="bn" value={d.brandName} onChange={(e) => setD({ ...d, brandName: e.target.value })} />
          </Field>
          <Field label="No. WhatsApp hubungan" htmlFor="wa"><Input id="wa" value={d.whatsapp} onChange={(e) => setD({ ...d, whatsapp: e.target.value })} /></Field>
          <Field label="Teks amaran penipuan" htmlFor="as"><Textarea id="as" value={d.antiScam} onChange={(e) => setD({ ...d, antiScam: e.target.value })} /></Field>
        </Card>
        <Card className="space-y-4">
          <Field label="Tempoh sah pautan bayaran (jam)" htmlFor="pl"><Input id="pl" type="number" value={d.paymentLinkHours} onChange={(e) => setD({ ...d, paymentLinkHours: Number(e.target.value) })} /></Field>
          <div>
            <p className="mb-2 text-sm font-semibold">Tetapan OTP (paparan sahaja)</p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-cream p-3"><p className="text-ink-3">Panjang kod</p><p className="font-semibold">{d.otpLength} digit</p></div>
              <div className="rounded-xl bg-cream p-3"><p className="text-ink-3">Tempoh sah</p><p className="font-semibold">{d.otpValidityMin} minit</p></div>
              <div className="rounded-xl bg-cream p-3"><p className="text-ink-3">Saluran</p><p className="font-semibold">E-mel</p></div>
              <div className="rounded-xl bg-cream p-3"><p className="text-ink-3">Had cubaan</p><p className="font-semibold">5 kali / 15 minit</p></div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ---------------- Complaints ---------------- */
function Complaints() {
  const complaints = useStore((s) => s.complaints);
  const update = useStore((s) => s.updateComplaint);
  const agents = useStore((s) => s.agents);
  const setAgent = useStore((s) => s.setAgentStatus);
  const [open, setOpen] = useState<string | null>(null);
  const c = complaints.find((x) => x.id === open);
  const TYPE = { ejen_palsu: 'Ejen palsu / disyaki', bayaran: 'Bayaran', lain: 'Lain-lain' };
  return (
    <div>
      <PageHeader title="Aduan" sub="Laporan daripada orang awam, termasuk ejen palsu." />
      <DataTable
        rows={complaints}
        rowKey={(x) => x.id}
        onRowClick={(x) => setOpen(x.id)}
        initialSort={{ key: 'd', dir: 'desc' }}
        columns={[
          { key: 'd', header: 'Tarikh', render: (x) => fmtDateTime(x.createdAt), sort: (x) => x.createdAt },
          { key: 's', header: 'Perkara', render: (x) => <div><p className="font-semibold">{x.subject}</p><p className="max-w-md truncate text-xs text-ink-3">{x.detail}</p></div> },
          { key: 't', header: 'Jenis', render: (x) => <Badge tone={x.type === 'ejen_palsu' ? 'bad' : 'neutral'}>{TYPE[x.type]}</Badge> },
          { key: 'a', header: 'Ejen', render: (x) => x.agentCode ?? '—' },
          { key: 'st', header: 'Status', render: (x) => <StatusChip status={x.status} />, sort: (x) => x.status },
        ]}
      />
      <Drawer open={!!c} onClose={() => setOpen(null)} title="Butiran aduan">
        {c && (
          <div className="space-y-4">
            <StatusChip status={c.status} />
            <h3 className="text-lg font-semibold">{c.subject}</h3>
            <p className="text-sm text-ink-2">{c.detail}</p>
            <p className="text-sm text-ink-3">Diterima {fmtDateTime(c.createdAt)}{c.reporterPhone ? ` · pelapor ${c.reporterPhone}` : ''}</p>
            {c.agentCode && (
              <Notice tone="warn" icon={<AlertTriangle className="h-5 w-5" />} title={`Kod ejen dilaporkan: ${c.agentCode}`}>
                {agents.find((a) => a.code === c.agentCode) ? `Status semasa: ${agents.find((a) => a.code === c.agentCode)!.status}` : 'Tiada ejen berdaftar dengan kod ini (kemungkinan penyamar).'}
                {agents.find((a) => a.code === c.agentCode)?.status === 'active' && (
                  <Button size="sm" variant="danger" className="mt-2" onClick={() => { setAgent(c.agentCode!, 'suspended'); toast({ title: `Ejen ${c.agentCode} digantung`, tone: 'bad' }); }}>Gantung ejen serta-merta</Button>
                )}
              </Notice>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => update(c.id, 'disiasat')}><ListChecks className="h-4 w-4" /> Tanda disiasat</Button>
              <Button onClick={() => update(c.id, 'selesai')}><CheckCircle2 className="h-4 w-4" /> Tanda selesai</Button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
