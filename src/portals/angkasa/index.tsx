import { useMemo, useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import { AlertTriangle, Building, CalendarClock, FileSpreadsheet, Gauge, HandCoins, Layers, Mail, Plus, Upload, Users } from 'lucide-react';
import { useStore, toast } from '@/store/store';
import { totals, useTxRows } from '@/store/selectors';
import { PersonaGate, PortalLayout, type NavItem } from '@/app/layouts';
import { Badge, Button, Card, CardHeader, Field, Input, Money, Notice, PageHeader, Stat, StatusChip, Tabs } from '@/components/ui';
import { DataTable, FilterSelect, type Column } from '@/components/DataTable';
import { Drawer, Modal } from '@/components/overlays';
import { MoneyBarChart } from '@/components/charts';
import { ShareLinkCard } from '@/components/widgets';
import { BookingDrawer, LedgerTable, SettlementTable } from '@/portals/shared/finance';
import { ProgrammeWizard } from '@/portals/shared/ProgrammeWizard';
import { ProgrammeDetail } from '@/portals/organiser/Programmes';
import { effectiveStatus, instalmentDeadline, isConfirmed, nextDue, paidAmount } from '@/lib/booking';
import { fmtDate, monthKey, monthLabelFromKey } from '@/lib/dates';
import { num, rm, rmShort } from '@/lib/money';
import { maskIc } from '@/lib/ids';
import type { Booking, Koperasi } from '@/data/types';

const ORG = 'org_angkasa';

export default function AngkasaPortal() {
  const nav: NavItem[] = [
    { to: '/angkasa', label: 'Papan pemuka', icon: <Gauge />, end: true },
    { to: '/angkasa/koperasi', label: 'Koperasi', icon: <Building /> },
    { to: '/angkasa/ahli', label: 'Ahli', icon: <Users /> },
    { to: '/angkasa/program', label: 'Program ANGKASA', icon: <Layers /> },
    { to: '/angkasa/ansuran', label: 'Ansuran', icon: <CalendarClock /> },
    { to: '/angkasa/kewangan', label: 'Kewangan', icon: <HandCoins /> },
  ];
  return (
    <PersonaGate want={['angkasa']}>
      <Routes>
        <Route element={<PortalLayout nav={nav} title="Biro Angkasa" subtitle="Program qurban ahli koperasi" status="approved" accent="Portal ANGKASA" />}>
          <Route index element={<Dashboard />} />
          <Route path="koperasi" element={<KoperasiPage />} />
          <Route path="ahli" element={<Members />} />
          <Route path="program" element={<ProgrammePage />} />
          <Route path="program/baru" element={<NewProgramme />} />
          <Route path="program/:id" element={<ProgrammeDetail base="/angkasa" />} />
          <Route path="ansuran" element={<Instalments />} />
          <Route path="kewangan" element={<Finance />} />
          <Route path="*" element={<Dashboard />} />
        </Route>
      </Routes>
    </PersonaGate>
  );
}

function useAngkasaBookings() {
  const programmes = useStore((s) => s.programmes);
  const bookings = useStore((s) => s.bookings);
  return useMemo(() => {
    const pids = new Set(programmes.filter((p) => p.organiserId === ORG).map((p) => p.id));
    return bookings.filter((b) => pids.has(b.programmeId));
  }, [programmes, bookings]);
}

function Dashboard() {
  const bookings = useAngkasaBookings();
  const koperasi = useStore((s) => s.koperasi);
  const rows = useTxRows((r) => r.organiser.id === ORG);
  const t = totals(rows);
  const confirmed = bookings.filter(isConfirmed);
  const members = new Set(confirmed.map((b) => b.memberId)).size;
  const inst = confirmed.filter((b) => b.plan === 'instalment');
  const active = inst.filter((b) => effectiveStatus(b) === 'ansuran_aktif').length;
  const arrears = inst.filter((b) => effectiveStatus(b) === 'tertunggak');
  const dueSoFar = inst.reduce((a, b) => a + b.instalment!.schedule.filter((i) => new Date(i.due) <= new Date()).reduce((x, i) => x + i.amount, 0), 0);
  const paidSoFar = inst.reduce((a, b) => a + b.instalment!.schedule.filter((i) => i.paidAt && new Date(i.due) <= new Date()).reduce((x, i) => x + i.amount, 0), 0);
  const rate = dueSoFar ? Math.round((paidSoFar / dueSoFar) * 1000) / 10 : 100;
  const months = [...new Set(rows.map((r) => monthKey(r.tx.paidAt)))].sort();
  const chart = months.map((m) => ({
    label: monthLabelFromKey(m),
    penuh: Math.round(rows.filter((r) => monthKey(r.tx.paidAt) === m && !r.tx.instalmentNo).reduce((a, r) => a + r.split.gross, 0)),
    ansuran: Math.round(rows.filter((r) => monthKey(r.tx.paidAt) === m && r.tx.instalmentNo).reduce((a, r) => a + r.split.gross, 0)),
  }));
  return (
    <div>
      <PageHeader eyebrow="Biro Angkasa" title="Papan pemuka" sub="Program Qurban Ahli Koperasi ANGKASA 1448H" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <Stat tone="brand" label="Ahli menempah" value={num(members)} />
        <Stat label="Bahagian" value={num(confirmed.reduce((a, b) => a + b.names.length, 0))} />
        <Stat label="Kutipan kasar" value={rmShort(t.gross)} />
        <Stat label="Ansuran aktif" value={active} />
        <Stat label="Ahli tertunggak" value={arrears.length} sub={<span className="text-bad">perlu tindakan</span>} />
        <Stat tone="gold" label="Kadar kutipan" value={`${rate}%`} sub="ansuran yang telah matang" />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Kutipan mengikut bulan" sub="Bayaran penuh dan ansuran" />
          <MoneyBarChart data={chart} keys={[{ key: 'penuh', label: 'Bayar penuh' }, { key: 'ansuran', label: 'Ansuran' }]} stacked />
        </Card>
        <Card pad={false}>
          <div className="p-5 pb-0"><CardHeader title="Mengikut koperasi" /></div>
          <KoperasiTable koperasi={koperasi} bookings={bookings} compact />
        </Card>
      </div>
    </div>
  );
}

function KoperasiTable({ koperasi, bookings, compact, onLink }: { koperasi: Koperasi[]; bookings: Booking[]; compact?: boolean; onLink?: (k: Koperasi) => void }) {
  const approve = useStore((s) => s.approveKoperasi);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <thead className="border-y border-line bg-soft/50 text-left text-xs uppercase tracking-wide text-ink-3">
          <tr><th className="px-5 py-2">Koperasi</th><th className="px-3 py-2 text-right">Ahli</th><th className="px-3 py-2 text-right">Tempahan</th><th className="px-3 py-2 text-right">Tertunggak</th>{!compact && <th className="px-3 py-2">Status</th>}{!compact && <th className="px-5 py-2" />}</tr>
        </thead>
        <tbody>
          {koperasi.map((k) => {
            const bs = bookings.filter((b) => b.koperasiId === k.id && isConfirmed(b));
            const arr = bs.filter((b) => effectiveStatus(b) === 'tertunggak').length;
            return (
              <tr key={k.id} className="border-b border-line">
                <td className="px-5 py-3"><p className="font-medium">{k.shortName}</p>{!compact && <p className="text-xs text-ink-3">{k.angkasaRegNo} · {k.state}</p>}</td>
                <td className="px-3 py-3 text-right">{num(k.memberCount)}</td>
                <td className="px-3 py-3 text-right">{bs.length}</td>
                <td className="px-3 py-3 text-right">{arr ? <Badge tone="bad">{arr}</Badge> : '0'}</td>
                {!compact && <td className="px-3 py-3"><StatusChip status={k.status} /></td>}
                {!compact && (
                  <td className="px-5 py-3 text-right">
                    {k.status === 'pending' ? <Button size="sm" onClick={() => { approve(k.id); toast({ title: `${k.shortName} diluluskan` }); }}>Luluskan</Button> : <Button size="sm" variant="outline" onClick={() => onLink?.(k)}>Pautan & QR</Button>}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function KoperasiPage() {
  const koperasi = useStore((s) => s.koperasi);
  const bookings = useAngkasaBookings();
  const add = useStore((s) => s.addKoperasi);
  const [link, setLink] = useState<Koperasi | null>(null);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: '', shortName: '', angkasaRegNo: '', state: '' });
  return (
    <div>
      <PageHeader title="Koperasi" sub="Koperasi berdaftar di bawah ANGKASA. Setiap koperasi mempunyai pautan sendiri." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Tambah koperasi</Button>} />
      <Card pad={false}><KoperasiTable koperasi={koperasi} bookings={bookings} onLink={setLink} /></Card>
      <Drawer open={!!link} onClose={() => setLink(null)} title={link?.shortName ?? ''}>
        {link && <ShareLinkCard title={`Pautan ${link.shortName}`} path={`/k/${link.slug}`} waText={`Program qurban ahli ${link.shortName}. Bayar penuh atau ansuran:`} stats={{ clicks: useStore.getState().shareLinks.find((l) => l.id === `lnk_${link.id}`)?.clicks ?? 0, bookings: bookings.filter((b) => b.koperasiId === link.id && b.source === 'koperasi_link' && isConfirmed(b)).length, sales: bookings.filter((b) => b.koperasiId === link.id && b.source === 'koperasi_link').reduce((a, b) => a + paidAmount(b), 0) }} />}
      </Drawer>
      <Modal open={open} onClose={() => setOpen(false)} title="Tambah koperasi" footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Batal</Button><Button disabled={!f.name || !f.angkasaRegNo} onClick={() => { add({ ...f, shortName: f.shortName || f.name, slug: f.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-berhad$/, '') }); setOpen(false); toast({ title: 'Koperasi ditambah', body: 'Status: menunggu kelulusan.' }); }}>Tambah</Button></>}>
        <div className="grid gap-3">
          <Field label="Nama koperasi" htmlFor="kn"><Input id="kn" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Koperasi … Berhad" /></Field>
          <Field label="Nama ringkas" htmlFor="ks"><Input id="ks" value={f.shortName} onChange={(e) => setF({ ...f, shortName: e.target.value })} /></Field>
          <Field label="No. pendaftaran ANGKASA" htmlFor="kr"><Input id="kr" value={f.angkasaRegNo} onChange={(e) => setF({ ...f, angkasaRegNo: e.target.value })} /></Field>
          <Field label="Negeri" htmlFor="kst"><Input id="kst" value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}

function Members() {
  const members = useStore((s) => s.members);
  const koperasi = useStore((s) => s.koperasi);
  const importMembers = useStore((s) => s.importMembers);
  const bookings = useAngkasaBookings();
  const [kop, setKop] = useState('');
  const [ver, setVer] = useState('');
  const [imp, setImp] = useState<'closed' | 'pick' | 'preview' | 'done'>('closed');
  const [impKop, setImpKop] = useState('kop_kgs');
  const booked = new Set(bookings.filter(isConfirmed).map((b) => b.memberId));
  const list = members.filter((m) => (!kop || m.koperasiId === kop) && (!ver || (ver === 'ya' ? m.verified : !m.verified)));
  type M = (typeof members)[number];
  const cols: Column<M>[] = [
    { key: 'n', header: 'Nama', render: (m) => <span className="font-medium">{m.name}</span>, sort: (m) => m.name },
    { key: 'no', header: 'No. ahli', render: (m) => <span className="font-mono text-xs">{m.memberNo}</span>, sort: (m) => m.memberNo },
    { key: 'ic', header: 'No. KP', render: (m) => <span className="font-mono text-xs">{maskIc(m.ic)}</span> },
    { key: 'k', header: 'Koperasi', render: (m) => <span className="text-xs">{koperasi.find((k) => k.id === m.koperasiId)?.shortName}</span>, hideOnMobile: true },
    { key: 'v', header: 'Pengesahan', render: (m) => (m.verified ? <Badge tone="ok">E-mel disahkan</Badge> : <Badge tone="warn">Belum disahkan</Badge>) },
    { key: 'b', header: 'Qurban', render: (m) => (booked.has(m.id) ? <Badge tone="brand">Menempah</Badge> : <span className="text-ink-3">—</span>) },
  ];
  const sample = [
    ['Noraini binti Hashim', '780512-10-5032', 'KGS-01290', 'noraini.h@contoh.my'],
    ['Mohd Rizal bin Ahmad', '830921-08-5547', 'KGS-01291', 'rizal.a@contoh.my'],
    ['Siti Hajar binti Musa', '900115-14-6120', 'KGS-01292', 'hajar.m@contoh.my'],
    ['Kamal bin Othman', '751030-06-5399', 'KGS-01293', 'kamal.o@contoh.my'],
  ];
  return (
    <div>
      <PageHeader title="Ahli" sub={`${num(koperasi.reduce((a, k) => a + k.memberCount, 0))} ahli berdaftar. Hanya ahli dalam senarai boleh menempah.`} actions={<Button onClick={() => setImp('pick')}><Upload className="h-4 w-4" /> Import senarai ahli (CSV)</Button>} />
      <DataTable
        rows={list}
        columns={cols}
        rowKey={(m) => m.id}
        search={(m) => `${m.name} ${m.memberNo} ${m.ic}`}
        searchPlaceholder="Cari nama, No. ahli, No. KP…"
        toolbar={
          <>
            <FilterSelect label="Koperasi" value={kop} onChange={setKop} options={[{ value: '', label: 'Semua koperasi' }, ...koperasi.map((k) => ({ value: k.id, label: k.shortName }))]} />
            <FilterSelect label="Pengesahan" value={ver} onChange={setVer} options={[{ value: '', label: 'Semua' }, { value: 'ya', label: 'Disahkan' }, { value: 'tidak', label: 'Belum disahkan' }]} />
          </>
        }
      />
      <Modal
        open={imp !== 'closed'}
        onClose={() => setImp('closed')}
        title="Import senarai ahli"
        size="lg"
        footer={
          imp === 'preview' ? (
            <><Button variant="ghost" onClick={() => setImp('pick')}>Kembali</Button><Button onClick={() => { importMembers(impKop, 1240); setImp('done'); }}>Import 1,240 ahli</Button></>
          ) : imp === 'done' ? (
            <Button onClick={() => setImp('closed')}>Selesai</Button>
          ) : undefined
        }
      >
        {imp === 'pick' && (
          <div className="space-y-4">
            <Field label="Koperasi" htmlFor="ik">
              <select id="ik" className="min-h-11 w-full rounded-xl border border-line px-3" value={impKop} onChange={(e) => setImpKop(e.target.value)}>
                {koperasi.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
              </select>
            </Field>
            <button onClick={() => setImp('preview')} className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line bg-cream p-8 text-center hover:border-brand">
              <FileSpreadsheet className="h-8 w-8 text-brand" />
              <span className="font-semibold">Pilih fail CSV</span>
              <span className="text-xs text-ink-3">Lajur: nama, no_kp, no_ahli, emel, telefon (demo: klik untuk guna fail contoh)</span>
            </button>
          </div>
        )}
        {imp === 'preview' && (
          <div className="space-y-3">
            <p className="text-sm"><strong>senarai-ahli-1448.csv</strong> · 1,240 baris · 0 ralat · 3 pendua diabaikan</p>
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-sm">
                <thead className="bg-soft/60 text-left text-xs uppercase text-ink-3"><tr><th className="px-3 py-2">Nama</th><th className="px-3 py-2">No. KP</th><th className="px-3 py-2">No. ahli</th><th className="px-3 py-2">E-mel</th></tr></thead>
                <tbody>{sample.map((r) => <tr key={r[2]} className="border-t border-line">{r.map((c, i) => <td key={i} className="px-3 py-2">{i === 1 ? maskIc(c) : c}</td>)}</tr>)}<tr className="border-t border-line"><td colSpan={4} className="px-3 py-2 text-center text-ink-3">… 1,236 baris lagi</td></tr></tbody>
              </table>
            </div>
          </div>
        )}
        {imp === 'done' && <Notice tone="ok" title="1,240 ahli diimport">Ahli boleh mengesahkan keahlian dengan No. KP atau No. ahli dan OTP e-mel.</Notice>}
      </Modal>
    </div>
  );
}

function ProgrammePage() {
  const p = useStore((s) => s.programmes.find((x) => x.organiserId === ORG && x.status === 'live'));
  const navigate = useNavigate();
  if (!p) return null;
  return (
    <div>
      <ProgrammeDetailWrapper id={p.id} />
      <div className="mt-6"><Button variant="outline" onClick={() => navigate('/angkasa/program/baru')}><Plus className="h-4 w-4" /> Cipta program fasa baharu</Button></div>
    </div>
  );
}
function ProgrammeDetailWrapper({ id }: { id: string }) {
  const navigate = useNavigate();
  const p = useStore((s) => s.programmes.find((x) => x.id === id))!;
  return (
    <div>
      <PageHeader eyebrow="Program ANGKASA" title={p.title} sub={p.locationLabel} actions={<Button variant="outline" onClick={() => navigate(`/angkasa/program/${id}`)}>Butiran penuh</Button>} />
      <div className="grid gap-4 md:grid-cols-3">
        <Card><p className="text-sm text-ink-3">Harga</p><p className="text-2xl font-bold">{rm(p.packages[0].price)}</p><p className="text-xs text-ink-3">1/7 bahagian lembu</p></Card>
        <Card><p className="text-sm text-ink-3">Ansuran dibenarkan</p><p className="text-2xl font-bold">{p.paymentOptions.months.join(' / ')} bulan</p><p className="text-xs text-ink-3">Potongan gaji BPA: {p.paymentOptions.bpa ? 'dibenarkan' : 'tidak'}</p></Card>
        <Card><p className="text-sm text-ink-3">Bayaran akhir sebelum</p><p className="text-2xl font-bold">{fmtDate(instalmentDeadline(p))}</p><p className="text-xs text-ink-3">sembelihan {fmtDate(p.slaughterDates[0])}</p></Card>
      </div>
    </div>
  );
}
function NewProgramme() {
  const navigate = useNavigate();
  return (
    <div>
      <PageHeader title="Cipta program ANGKASA" sub="Sertakan pilihan ansuran 3/6/10 bulan dan potongan gaji BPA." />
      <ProgrammeWizard organiserId={ORG} onDone={(p) => navigate(`/angkasa/program/${p.id}`)} onCancel={() => navigate('/angkasa/program')} />
    </div>
  );
}

function Instalments() {
  const bookings = useAngkasaBookings().filter((b) => b.plan === 'instalment' && isConfirmed(b));
  const koperasi = useStore((s) => s.koperasi);
  const remind = useStore((s) => s.remindArrears);
  const prog = useStore((s) => s.programmes.find((p) => p.id === 'prg_angkasa'))!;
  const [tab, setTab] = useState<'semua' | 'ansuran_aktif' | 'tertunggak' | 'dibayar'>('semua');
  const [drawer, setDrawer] = useState<string | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const list = bookings.filter((b) => tab === 'semua' || effectiveStatus(b) === tab);
  const arrears = bookings.filter((b) => effectiveStatus(b) === 'tertunggak');
  const cols: Column<Booking>[] = [
    { key: 'r', header: 'Rujukan', render: (b) => <span className="font-mono text-xs font-semibold text-brand">{b.ref}</span>, sort: (b) => b.ref },
    { key: 'n', header: 'Ahli', render: (b) => <div><p className="font-medium">{b.payer.name}</p><p className="text-xs text-ink-3">{koperasi.find((k) => k.id === b.koperasiId)?.shortName}</p></div>, sort: (b) => b.payer.name },
    { key: 'p', header: 'Pelan', render: (b) => <span className="text-xs">{b.instalment!.months} bln · {b.instalment!.method}</span>, hideOnMobile: true },
    { key: 'paid', header: 'Dibayar', align: 'right', render: (b) => <div><Money v={paidAmount(b)} /><p className="text-xs text-ink-3">{b.instalment!.schedule.filter((i) => i.paidAt).length}/{b.instalment!.months}</p></div>, sort: (b) => paidAmount(b) },
    { key: 'next', header: 'Seterusnya', render: (b) => (nextDue(b) ? fmtDate(nextDue(b)!.due) : '—'), sort: (b) => nextDue(b)?.due ?? '' },
    { key: 's', header: 'Status', render: (b) => <StatusChip status={effectiveStatus(b)} /> },
  ];
  return (
    <div>
      <PageHeader title="Ansuran" sub="Pelan ansuran ahli, tunggakan dan peringatan." />
      <Notice tone="warn" className="mb-5" icon={<AlertTriangle className="h-5 w-5" />} title="Polisi (placeholder — keputusan perniagaan belum dimuktamadkan)">
        Qurban hanya dilaksanakan selepas bayaran penuh diterima sebelum {fmtDate(instalmentDeadline(prog))}.
      </Notice>
      <Card className="mb-5 border-bad-line">
        <CardHeader
          title={`Senarai tunggakan (${arrears.length})`}
          sub="Ahli dengan sekurang-kurangnya satu ansuran lewat"
          action={<Button variant="danger" disabled={!arrears.length} onClick={() => { const refs = sel.length ? sel : arrears.map((b) => b.ref); remind(refs); setSel([]); toast({ title: `E-mel peringatan dihantar kepada ${refs.length} ahli` }); }}><Mail className="h-4 w-4" /> Hantar peringatan e-mel{sel.length ? ` (${sel.length})` : ' (semua)'}</Button>}
        />
        <div className="space-y-2">
          {arrears.map((b) => {
            const due = nextDue(b)!;
            return (
              <label key={b.ref} className="flex cursor-pointer flex-wrap items-center gap-3 rounded-xl bg-bad-bg/60 px-3 py-2.5 text-sm">
                <input type="checkbox" className="h-5 w-5 accent-[#8A1C14]" checked={sel.includes(b.ref)} onChange={(e) => setSel(e.target.checked ? [...sel, b.ref] : sel.filter((x) => x !== b.ref))} />
                <span className="font-mono text-xs font-semibold">{b.ref}</span>
                <span className="flex-1 font-medium">{b.payer.name} · {koperasi.find((k) => k.id === b.koperasiId)?.shortName}</span>
                <span className="text-bad">Ansuran {due.no} {rm(due.amount)} lewat sejak {fmtDate(due.due)}</span>
                {b.history.some((h) => h.status === 'peringatan') && <Badge>Peringatan dihantar</Badge>}
              </label>
            );
          })}
        </div>
      </Card>
      <Tabs value={tab} onChange={setTab} className="mb-4 w-fit" items={[{ value: 'semua', label: 'Semua', count: bookings.length }, { value: 'ansuran_aktif', label: 'Aktif', count: bookings.filter((b) => effectiveStatus(b) === 'ansuran_aktif').length }, { value: 'tertunggak', label: 'Tertunggak', count: arrears.length }, { value: 'dibayar', label: 'Selesai', count: bookings.filter((b) => effectiveStatus(b) === 'dibayar').length }]} />
      <DataTable rows={list} columns={cols} rowKey={(b) => b.ref} onRowClick={(b) => setDrawer(b.ref)} search={(b) => `${b.ref} ${b.payer.name}`} initialSort={{ key: 'next', dir: 'asc' }} />
      <BookingDrawer bookingRef={drawer} onClose={() => setDrawer(null)} actor="Biro Angkasa" />
    </div>
  );
}

function Finance() {
  const rows = useTxRows((r) => r.organiser.id === ORG);
  const t = totals(rows);
  const [tab, setTab] = useState<'lejar' | 'penyelesaian'>('lejar');
  return (
    <div>
      <PageHeader title="Kewangan" sub="Lejar dan penyelesaian program ANGKASA." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="brand" label="Kutipan kasar" value={rm(t.gross)} />
        <Stat label="Yuran platform" value={rm(t.platform)} />
        <Stat label="Caj gerbang" value={rm(t.gateway)} />
        <Stat label="Bersih" value={rm(t.net)} />
      </div>
      <Tabs value={tab} onChange={setTab} className="mb-4 w-fit" items={[{ value: 'lejar', label: 'Lejar' }, { value: 'penyelesaian', label: 'Penyelesaian' }]} />
      {tab === 'lejar' ? <LedgerTable scope={(r) => r.organiser.id === ORG} exportName="lejar-angkasa" /> : <SettlementTable organiserId={ORG} />}
    </div>
  );
}

