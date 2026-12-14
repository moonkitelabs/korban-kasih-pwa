import { useShallow } from 'zustand/react/shallow';
import { useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Copy, Download, FileImage, Film, FileText, Home, Hourglass, MessageCircle, Minus, Plus, ShoppingCart, Trophy, Users, Wallet } from 'lucide-react';
import { useStore, toast } from '@/store/store';
import { agentStats, linkStats, useTxRows } from '@/store/selectors';
import { PhoneAppLayout, type NavItem, PersonaGate, Logo } from '@/app/layouts';
import { Badge, Button, Card, Checkbox, cx, EmptyState, Field, ImagePlaceholder, Input, Money, Notice, Select, StatusChip, Tabs } from '@/components/ui';
import { ShareLinkCard, CopyField } from '@/components/widgets';
import { effectiveStatus, isListed, sharesFor } from '@/lib/booking';
import { fmtDate, fmtDateTime, hoursLeft } from '@/lib/dates';
import { rm, num } from '@/lib/money';
import { PKG_LABEL } from '@/lib/labels';
import { demoUrl, publicUrl, copyText, waShareUrl } from '@/lib/share';
import { DEMO_AGENT_CODE } from '@/demo/personas';
import type { Booking } from '@/data/types';

export default function AgentApp() {
  return (
    <Routes>
      <Route path="daftar" element={<Register />} />
      <Route
        path="*"
        element={
          <PersonaGate want={['agent']}>
            <Inner />
          </PersonaGate>
        }
      />
    </Routes>
  );
}

function useAgent() {
  return useStore((s) => s.agents.find((a) => a.code === DEMO_AGENT_CODE))!;
}

function Inner() {
  const agent = useAgent();
  const tabs: NavItem[] = [
    { to: '/ejen', label: 'Utama', icon: <Home />, end: true },
    { to: '/ejen/tempah', label: 'Tempah', icon: <ShoppingCart /> },
    { to: '/ejen/pelanggan', label: 'Pelanggan', icon: <Users /> },
    { to: '/ejen/komisen', label: 'Komisen', icon: <Wallet /> },
    { to: '/ejen/bahan', label: 'Bahan', icon: <FileImage /> },
  ];
  return (
    <Routes>
      <Route element={<PhoneAppLayout tabs={tabs} title={<span>Ejen {agent.code}</span>} />}>
        <Route index element={<HomeTab />} />
        <Route path="tempah" element={<BookForCustomer />} />
        <Route path="pelanggan" element={<Customers />} />
        <Route path="komisen" element={<Commission />} />
        <Route path="bahan" element={<Materials />} />
        <Route path="*" element={<HomeTab />} />
      </Route>
    </Routes>
  );
}

function HomeTab() {
  const agent = useAgent();
  const agents = useStore((s) => s.agents);
  const bookings = useStore((s) => s.bookings);
  const links = useStore(useShallow((s) => s.shareLinks.filter((l) => l.ownerType === 'agent' && l.ownerId === agent.code)));
  const programmes = useStore((s) => s.programmes);
  const organisers = useStore((s) => s.organisers);
  const rows = useTxRows();
  const st = agentStats(agent, rows, bookings);
  const board = agents.filter((a) => a.status === 'active').map((a) => ({ a, s: agentStats(a, rows, bookings).sales })).sort((x, y) => y.s - x.s).slice(0, 5);
  const myLinks = links.filter((l) => {
    const p = programmes.find((x) => x.id === l.programmeId);
    return p && isListed(p, organisers.find((o) => o.id === p.organiserId));
  });
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-ink-3">Assalamualaikum,</p>
        <h1 className="text-2xl font-semibold">{agent.name}</h1>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 rounded-[20px] bg-brand p-4 text-white">
          <p className="text-sm text-white/75">Komisen belum dibayar</p>
          <p className="tabular text-3xl font-bold">{rm(st.due)}</p>
          <p className="text-xs text-white/70">Dibayar setakat ini {rm(st.paid)}</p>
        </div>
        <Card className="p-4"><p className="text-xs text-ink-3">Jualan</p><p className="tabular text-lg font-bold">{rm(st.sales)}</p></Card>
        <Card className="p-4"><p className="text-xs text-ink-3">Bahagian</p><p className="tabular text-lg font-bold">{num(st.shares)}</p></Card>
      </div>
      <Notice tone="bad" icon={<AlertTriangle className="h-5 w-5" />}>Jangan sekali-kali menerima tunai atau pindahan wang. Semua bayaran melalui pautan rasmi.</Notice>
      <Link to="/ejen/tempah" className="flex items-center justify-between rounded-2xl border border-gold bg-[#FBF3E1] p-4 font-semibold">
        <span>Tempah untuk pelanggan</span> <ArrowRight className="h-5 w-5 text-warn" />
      </Link>
      <section>
        <h2 className="mb-3 text-lg font-semibold">Pautan saya</h2>
        <div className="space-y-3">
          {myLinks.map((l) => {
            const p = programmes.find((x) => x.id === l.programmeId)!;
            return <ShareLinkCard key={l.id} compact title={p.title} sub={organisers.find((o) => o.id === p.organiserId)?.name} path={l.path} waText={`Assalamualaikum. Jom sertai ${p.title}. Tempah & bayar terus melalui halaman rasmi (kod ejen saya ${agent.code}):`} stats={{ clicks: l.clicks, ...linkStats(l, bookings, rows) }} />;
          })}
          {!myLinks.length && <EmptyState title="Tiada pautan aktif" sub="Pautan dijana selepas penganjur meluluskan anda." />}
        </div>
      </section>
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Papan pendahulu</h2>
          <Badge tone="gold"><Trophy className="h-3 w-3" /> Kempen Zulhijjah</Badge>
        </div>
        <Card className="p-0">
          <ol>
            {board.map((x, i) => (
              <li key={x.a.code} className={cx('flex items-center gap-3 border-b border-line px-4 py-3 last:border-0', x.a.code === agent.code && 'bg-ok-bg')}>
                <span className={cx('flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold', i === 0 ? 'bg-gold text-gold-ink' : 'bg-soft')}>{i + 1}</span>
                <span className="flex-1 font-medium">{x.a.code === agent.code ? <strong>Anda ({x.a.code})</strong> : x.a.code}</span>
                <Money v={x.s} className="text-sm" />
              </li>
            ))}
          </ol>
        </Card>
        <p className="mt-2 text-xs text-ink-3">Hadiah kempen: placeholder (cth. pakej umrah untuk ejen terbaik). Tertakluk kepada terma.</p>
      </section>
    </div>
  );
}

function BookForCustomer() {
  const agent = useAgent();
  const programmes = useStore((s) => s.programmes);
  const organisers = useStore((s) => s.organisers);
  const createBooking = useStore((s) => s.createBooking);
  const hours = useStore((s) => s.platform.paymentLinkHours);
  const allowed = programmes.filter((p) => p.stream !== 'angkasa' && isListed(p, organisers.find((o) => o.id === p.organiserId)) && (agent.platformLevel || agent.organiserLinks.some((l) => l.organiserId === p.organiserId && l.status === 'approved')));
  const [pid, setPid] = useState(allowed[0]?.id ?? '');
  const p = allowed.find((x) => x.id === pid);
  const [pkgId, setPkgId] = useState(p?.packages[0].id ?? '');
  const pkg = p?.packages.find((x) => x.id === pkgId) ?? p?.packages[0];
  const [units, setUnits] = useState(1);
  const shares = pkg ? sharesFor(pkg, units) : 1;
  const [names, setNames] = useState<string[]>(['']);
  const [payer, setPayer] = useState({ name: '', phone: '', email: '' });
  const [ack, setAck] = useState(false);
  const [result, setResult] = useState<Booking | null>(null);
  const sync = (n: number) => setNames((x) => Array.from({ length: n }, (_, i) => x[i] ?? ''));
  const valid = !!pkg && names.length === shares && names.every((n) => n.trim().length >= 5) && payer.name.length > 2 && payer.phone.replace(/\D/g, '').length >= 9 && /\S+@\S+\.\S+/.test(payer.email) && ack;

  if (result) {
    const prog = programmes.find((x) => x.id === result.programmeId)!;
    const path = `/bayar/${result.ref}`;
    const msg = `Assalamualaikum ${result.payer.name}. Berikut pautan bayaran rasmi untuk tempahan qurban anda (${prog.title}, ${result.names.length} nama, ${rm(result.total)}). Rujukan ${result.ref}. Pautan sah ${hours} jam:\n${publicUrl(path)}\n\nSila bayar melalui pautan ini sahaja. Saya tidak menerima tunai atau pindahan wang.`;
    return (
      <div className="space-y-4">
        <div className="text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-brand" />
          <h1 className="mt-2 text-xl font-semibold">Pautan bayaran dijana</h1>
          <p className="text-sm text-ink-3">Rujukan {result.ref} · sah {hoursLeft(result.expiresAt)} jam (hingga {fmtDateTime(result.expiresAt)})</p>
        </div>
        <CopyField value={demoUrl(path)} label="Salin pautan" />
        <Card className="p-4">
          <p className="mb-2 text-sm font-semibold">Mesej WhatsApp</p>
          <p className="whitespace-pre-line rounded-xl bg-[#E7F6E7] p-3 text-sm">{msg}</p>
        </Card>
        <a href={waShareUrl(msg, result.payer.phone)} target="_blank" rel="noreferrer" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1F7A45] font-semibold text-white">
          <MessageCircle className="h-5 w-5" /> Hantar melalui WhatsApp
        </a>
        <Button block variant="outline" onClick={() => copyText(demoUrl(path))}><Copy className="h-4 w-4" /> Salin pautan</Button>
        <Link to={path} className="block text-center text-sm font-semibold text-brand underline">Buka pautan sebagai pelanggan (demo)</Link>
        <Notice tone="bad">Jangan terima tunai atau pindahan wang. Pelanggan mesti membayar melalui pautan ini.</Notice>
        <Button block variant="ghost" onClick={() => { setResult(null); setNames(['']); setUnits(1); setPayer({ name: '', phone: '', email: '' }); setAck(false); }}>Tempahan baharu</Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Tempah untuk pelanggan</h1>
      <Notice tone="bad" icon={<AlertTriangle className="h-5 w-5" />} title="Jangan terima tunai atau pindahan">Jana pautan bayaran rasmi; pelanggan membayar sendiri.</Notice>
      <Field label="Program" htmlFor="ap">
        <Select id="ap" value={pid} onChange={(e) => { setPid(e.target.value); const np = allowed.find((x) => x.id === e.target.value); setPkgId(np?.packages[0].id ?? ''); setUnits(1); sync(1); }}>
          {allowed.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
        </Select>
      </Field>
      {p && (
        <Field label="Pakej" htmlFor="apk">
          <Select id="apk" value={pkg?.id} onChange={(e) => { setPkgId(e.target.value); const np = p.packages.find((x) => x.id === e.target.value)!; setUnits(1); sync(sharesFor(np, 1)); }}>
            {p.packages.map((x) => <option key={x.id} value={x.id}>{PKG_LABEL[x.type]} · {rm(x.price)}</option>)}
          </Select>
        </Field>
      )}
      {pkg && pkg.type !== 'seekor_lembu' && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold">Kuantiti</span>
          <button aria-label="Kurangkan" className="flex h-11 w-11 items-center justify-center rounded-full border border-line" onClick={() => { const u = Math.max(1, units - 1); setUnits(u); sync(sharesFor(pkg, u)); }}><Minus className="h-4 w-4" /></button>
          <span className="w-6 text-center text-lg font-bold">{units}</span>
          <button aria-label="Tambah" className="flex h-11 w-11 items-center justify-center rounded-full border border-line" onClick={() => { const u = Math.min(pkg.type === 'bahagian_lembu' ? 7 : 5, units + 1); setUnits(u); sync(sharesFor(pkg, u)); }}><Plus className="h-4 w-4" /></button>
          <span className="ml-auto font-bold text-brand">{pkg && rm(pkg.price * units)}</span>
        </div>
      )}
      <div className="space-y-2">
        <p className="text-sm font-semibold">Nama peserta ({shares})</p>
        <p className="text-xs text-ink-3">Nama bin/binti Nama Bapa; tambah (arwah) jika telah meninggal dunia.</p>
        {names.map((n, i) => <Input key={i} aria-label={`Nama peserta ${i + 1}`} value={n} placeholder={`Nama peserta ${i + 1}`} onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))} />)}
      </div>
      <div className="space-y-3">
        <p className="text-sm font-semibold">Maklumat pembayar (pelanggan)</p>
        <Input aria-label="Nama pembayar" placeholder="Nama penuh" value={payer.name} onChange={(e) => setPayer({ ...payer, name: e.target.value })} />
        <Input aria-label="Telefon pembayar" placeholder="No. telefon (WhatsApp)" inputMode="tel" value={payer.phone} onChange={(e) => setPayer({ ...payer, phone: e.target.value })} />
        <Input aria-label="E-mel pembayar" placeholder="E-mel untuk resit" type="email" value={payer.email} onChange={(e) => setPayer({ ...payer, email: e.target.value })} />
      </div>
      <Checkbox checked={ack} onChange={setAck}>Saya mengesahkan saya tidak menerima sebarang tunai atau pindahan wang daripada pelanggan ini.</Checkbox>
      <Button block size="lg" disabled={!valid} onClick={() => {
        const b = createBooking({ programmeId: p!.id, packageId: pkg!.id, units, names: names.map((x) => x.trim()), payer: { ...payer, email: payer.email.trim().toLowerCase() }, source: 'agent_link', agentCode: agent.code, linkId: `lnk_${agent.code}_${p!.id}`, cameVia: 'Ejen', plan: 'full', createdBy: agent.code, meatOption: p!.meatOption ? 'agih_semua' : undefined });
        setResult(b);
        toast({ title: `Pautan bayaran ${hours} jam dijana`, body: b.ref });
      }}>
        Jana pautan bayaran ({hours} jam)
      </Button>
    </div>
  );
}

function Customers() {
  const agent = useAgent();
  const bookings = useStore(useShallow((s) => s.bookings.filter((b) => b.agentCode === agent.code)));
  const programmes = useStore((s) => s.programmes);
  const [tab, setTab] = useState<'semua' | 'menunggu_bayaran' | 'dibayar' | 'tamat_tempoh'>('semua');
  const list = [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).filter((b) => tab === 'semua' || effectiveStatus(b) === tab);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Pelanggan</h1>
      <Tabs value={tab} onChange={setTab} items={[{ value: 'semua', label: 'Semua' }, { value: 'menunggu_bayaran', label: 'Menunggu' }, { value: 'dibayar', label: 'Dibayar' }, { value: 'tamat_tempoh', label: 'Tamat' }]} />
      {!list.length && <EmptyState title="Tiada pelanggan" />}
      {list.map((b) => {
        const st = effectiveStatus(b);
        const p = programmes.find((x) => x.id === b.programmeId);
        return (
          <Card key={b.ref} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{b.payer.name}</p>
                <p className="text-xs text-ink-3">{b.ref} · {p?.title}</p>
              </div>
              <StatusChip status={st} />
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-ink-3">{b.names.length} nama · {fmtDate(b.createdAt)}</span>
              <Money v={b.total} strong />
            </div>
            {st === 'menunggu_bayaran' && (
              <div className="mt-3 flex items-center gap-2">
                <span className="flex items-center gap-1 text-xs text-warn"><Hourglass className="h-3.5 w-3.5" /> {hoursLeft(b.expiresAt)} jam lagi</span>
                <a className="ml-auto inline-flex min-h-9 items-center gap-1 rounded-full bg-[#1F7A45] px-3 text-xs font-semibold text-white" target="_blank" rel="noreferrer" href={waShareUrl(`Peringatan: pautan bayaran qurban anda (${b.ref}): ${publicUrl(`/bayar/${b.ref}`)}`, b.payer.phone)}><MessageCircle className="h-3.5 w-3.5" /> Ingatkan</a>
              </div>
            )}
            {st === 'tamat_tempoh' && <p className="mt-2 flex items-center gap-1 text-xs text-ink-3"><Clock className="h-3.5 w-3.5" /> Pautan tamat tempoh. <Link className="font-semibold text-brand underline" to={`/bayar/${b.ref}`}>Lihat</Link></p>}
          </Card>
        );
      })}
    </div>
  );
}

function Commission() {
  const agent = useAgent();
  const rows = useTxRows((r) => r.booking.agentCode === agent.code);
  const bookings = useStore((s) => s.bookings);
  const settlements = useStore((s) => s.settlements);
  const st = agentStats(agent, rows, bookings);
  const fees = useStore((s) => s.fees);
  const payouts = [...new Set(rows.filter((r) => r.tx.settlement === 'diselesaikan').map((r) => r.tx.batchId!))].map((id) => {
    const s = settlements.find((x) => x.id === id);
    return { id, period: s?.period ?? '', paidAt: s?.paidAt, amount: rows.filter((r) => r.tx.batchId === id).reduce((a, r) => a + r.split.agent, 0) };
  });
  const byPeriod = new Map<string, { period: string; paidAt?: string; amount: number }>();
  for (const p of payouts) {
    const x = byPeriod.get(p.period) ?? { period: p.period, paidAt: p.paidAt, amount: 0 };
    x.amount += p.amount;
    byPeriod.set(p.period, x);
  }
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Komisen</h1>
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4"><p className="text-xs text-ink-3">Belum dibayar</p><p className="tabular text-lg font-bold text-brand">{rm(st.due)}</p></Card>
        <Card className="p-4"><p className="text-xs text-ink-3">Telah dibayar</p><p className="tabular text-lg font-bold">{rm(st.paid)}</p></Card>
      </div>
      <p className="text-xs text-ink-3">Kadar {fees.agent.mode === 'pct' ? `${fees.agent.value}%` : rm(fees.agent.value) + '/bahagian'} daripada bayaran yang diterima. Komisen hanya dikira selepas pelanggan membayar; pemulangan membatalkan komisen.</p>
      <h2 className="pt-2 font-semibold">Bayaran komisen</h2>
      {[...byPeriod.values()].map((p) => (
        <div key={p.period} className="flex items-center justify-between rounded-xl bg-ok-bg px-4 py-3 text-sm">
          <span><strong>{p.period}</strong><br /><span className="text-xs text-ink-3">Dibayar {fmtDate(p.paidAt)}</span></span>
          <Money v={p.amount} strong />
        </div>
      ))}
      <h2 className="pt-2 font-semibold">Lejar mengikut tempahan</h2>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.tx.id} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm">
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold text-brand">{r.booking.ref}</p>
              <p className="truncate">{r.booking.payer.name}</p>
              <p className="text-xs text-ink-3">{fmtDate(r.tx.paidAt)} · jualan {rm(r.split.refunded ? 0 : r.tx.gross)}</p>
            </div>
            <div className="text-right">
              {r.split.refunded ? <Badge>Dibatalkan</Badge> : <Money v={r.split.agent} strong />}
              <p className="mt-1"><StatusChip status={r.tx.settlement === 'diselesaikan' ? 'dibayar' : 'belum'} /></p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Materials() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Bahan pemasaran</h1>
      {[
        { t: 'Poster WhatsApp (1080×1920)', i: <FileImage className="h-6 w-6" /> },
        { t: 'Video pendek 30 saat', i: <Film className="h-6 w-6" /> },
        { t: 'Risalah PDF A5', i: <FileText className="h-6 w-6" /> },
      ].map((x) => (
        <Card key={x.t} className="p-4">
          <ImagePlaceholder label={x.t} className="aspect-video" tone="cream" icon={x.i} />
          <div className="mt-3 flex items-center justify-between">
            <p className="text-sm font-semibold">{x.t}</p>
            <Button size="sm" variant="outline" onClick={() => toast({ title: 'Dimuat turun (demo)', body: x.t })}><Download className="h-4 w-4" /> Muat turun</Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

function Register() {
  const organisers = useStore(useShallow((s) => s.organisers.filter((o) => o.status === 'approved' && o.type !== 'angkasa')));
  const registerAgent = useStore((s) => s.registerAgent);
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', phone: '', ic: '', bankName: 'Maybank', account: '', code: '' });
  const [orgs, setOrgs] = useState<string[]>([]);
  const [platform, setPlatform] = useState(false);
  const [ack, setAck] = useState(false);
  const [done, setDone] = useState(false);
  const valid = f.name.length > 3 && f.phone.length >= 9 && f.ic.length >= 12 && f.account.length >= 8 && (orgs.length || platform) && ack;
  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto max-w-[440px] px-4 py-6">
        <Link to="/"><Logo /></Link>
        {done ? (
          <div className="mt-10 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-warn-bg"><Hourglass className="h-8 w-8 text-warn" /></div>
            <h1 className="mt-4 text-2xl font-semibold">Permohonan dihantar</h1>
            <p className="mt-2 text-ink-3">Menunggu kelulusan {platform ? 'platform' : 'penganjur'}. Anda akan dimaklumkan melalui WhatsApp dan e-mel. Pautan ejen anda dijana selepas diluluskan.</p>
            <Button className="mt-6" variant="outline" onClick={() => navigate('/')}>Ke laman utama</Button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <h1 className="text-2xl font-semibold">Daftar ejen</h1>
            <p className="text-sm text-ink-3">Kongsi pautan rasmi dan dapatkan komisen bagi setiap bayaran yang diterima.</p>
            <Field label="Nama penuh (seperti dalam KP)" htmlFor="rn"><Input id="rn" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="No. telefon" htmlFor="rp"><Input id="rp" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            <Field label="No. kad pengenalan" htmlFor="ri"><Input id="ri" value={f.ic} onChange={(e) => setF({ ...f, ic: e.target.value })} placeholder="900101-10-1234" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Bank" htmlFor="rb"><Select id="rb" value={f.bankName} onChange={(e) => setF({ ...f, bankName: e.target.value })}>{['Maybank', 'CIMB', 'Bank Islam', 'RHB', 'Bank Rakyat', 'Public Bank'].map((b) => <option key={b}>{b}</option>)}</Select></Field>
              <Field label="No. akaun" htmlFor="ra"><Input id="ra" inputMode="numeric" value={f.account} onChange={(e) => setF({ ...f, account: e.target.value })} /></Field>
            </div>
            <Field label="Kod ejen pilihan" htmlFor="rc" hint="Huruf sahaja, 3–8 aksara. cth. NAMA"><Input id="rc" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8) })} /></Field>
            <div>
              <p className="mb-2 text-sm font-semibold">Mewakili</p>
              <div className="space-y-2 rounded-2xl border border-line bg-white p-3">
                <Checkbox checked={platform} onChange={setPlatform}><strong>Platform</strong> (semua penganjur, kelulusan platform)</Checkbox>
                {organisers.map((o) => <Checkbox key={o.id} checked={orgs.includes(o.id)} onChange={(v) => setOrgs(v ? [...orgs, o.id] : orgs.filter((x) => x !== o.id))}>{o.name}</Checkbox>)}
              </div>
            </div>
            <div className="rounded-2xl border border-bad-line bg-bad-bg p-3 text-bad">
              <Checkbox checked={ack} onChange={setAck}><strong>Saya tidak akan menerima tunai atau pindahan wang.</strong> Saya faham pelanggaran akan menyebabkan penggantungan serta-merta.</Checkbox>
            </div>
            <Button block size="lg" disabled={!valid} onClick={() => {
              const code = (f.code || f.name.split(' ')[0].toUpperCase().replace(/[^A-Z]/g, '')).slice(0, 8) || 'BARU';
              registerAgent({ code, name: f.name, phone: f.phone, ic: f.ic, bank: { bankName: f.bankName, accountMasked: `•••• ${f.account.slice(-4)}` }, platformLevel: platform, organiserLinks: orgs.map((id) => ({ organiserId: id, status: 'pending' as const })) });
              setDone(true);
            }}>Hantar permohonan</Button>
          </div>
        )}
      </div>
    </div>
  );
}
