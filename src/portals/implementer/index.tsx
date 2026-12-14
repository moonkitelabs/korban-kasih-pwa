import { useShallow } from 'zustand/react/shallow';
import { createContext, useContext, useEffect, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { Beef, Camera, CheckCircle2, ChevronRight, ClipboardList, CloudOff, CloudUpload, ListOrdered, Loader2, Minus, Plus, ScanLine, Upload, Video, Wifi, WifiOff } from 'lucide-react';
import { useStore, toast } from '@/store/store';
import { PhoneAppLayout, PersonaGate, Logo, type NavItem } from '@/app/layouts';
import { Badge, Button, Card, cx, EmptyState, Field, Input, Notice, Progress, Select, Textarea } from '@/components/ui';
import { Modal } from '@/components/overlays';
import { DEMO_IMPLEMENTER_ID } from '@/demo/personas';
import type { AnimalStatus } from '@/data/types';

/* ---------------- i18n ---------------- */
type Lang = 'en' | 'bm';
const DICT = {
  myAnimals: ['My animals', 'Haiwan saya'],
  report: ['Report', 'Laporan'],
  uploads: ['Uploads', 'Muat naik'],
  scanTag: ['Scan tag', 'Imbas tag'],
  online: ['Online', 'Dalam talian'],
  offline: ['Offline', 'Luar talian'],
  offlineBanner: ['Offline · saved on phone, will upload automatically', 'Luar talian · disimpan dalam telefon, akan dimuat naik secara automatik'],
  waiting: ['Waiting for internet', 'Menunggu internet'],
  uploading: ['Uploading', 'Memuat naik'],
  done: ['Uploaded', 'Selesai'],
  viewNames: ['View names for lafaz', 'Lihat nama untuk lafaz'],
  status: ['Status', 'Status'],
  ready: ['Ready', 'Sedia'],
  slaughtered: ['Slaughtered', 'Disembelih'],
  distributed: ['Distributed', 'Diagihkan'],
  filling: ['Filling', 'Mengisi'],
  recordVideo: ['Record video', 'Rakam video'],
  takePhoto: ['Take photo', 'Ambil foto'],
  media: ['Media', 'Media'],
  queue: ['Upload queue', 'Baris gilir muat naik'],
  noQueue: ['Nothing waiting to upload', 'Tiada fail menunggu'],
  distReport: ['Distribution report', 'Laporan agihan'],
  location: ['Location / village', 'Lokasi / kampung'],
  date: ['Date', 'Tarikh'],
  families: ['Estimated families', 'Anggaran keluarga'],
  packs: ['Meat packs', 'Pek daging'],
  animalsInvolved: ['Animals involved', 'Haiwan terlibat'],
  photos: ['Photos', 'Foto'],
  photoGuide: ['Photo guide: show the crowd and the meat packs; avoid close-up faces, especially children.', 'Panduan foto: tunjukkan suasana dan pek daging; elakkan wajah dekat, terutamanya kanak-kanak.'],
  submit: ['Submit report', 'Hantar laporan'],
  queuedNote: ['Saved on phone. Will upload when back online.', 'Disimpan dalam telefon. Akan dimuat naik apabila kembali dalam talian.'],
  signIn: ['Sign in', 'Log masuk'],
  password: ['Password', 'Kata laluan'],
  emailPhone: ['Email or phone', 'E-mel atau telefon'],
  notes: ['Notes (optional)', 'Catatan (pilihan)'],
  share: ['share', 'bahagian'],
  programme: ['Programme', 'Program'],
  allDone: ['All tagged animals', 'Semua haiwan bertag'],
  camera: ['Point the camera at the ear tag', 'Halakan kamera ke tag telinga'],
  detected: ['Tag detected', 'Tag dikesan'],
  open: ['Open animal', 'Buka haiwan'],
  namesFor: ['Names for', 'Nama untuk'],
} as const;
type Key = keyof typeof DICT;
const LangCtx = createContext<{ lang: Lang; t: (k: Key) => string; setLang: (l: Lang) => void }>({ lang: 'en', t: (k) => DICT[k][0], setLang: () => undefined });
const useT = () => useContext(LangCtx);

const STATUS_KEY: Record<AnimalStatus, Key> = { mengisi: 'filling', sedia: 'ready', disembelih: 'slaughtered', diagihkan: 'distributed' };
const SIGNED = 'qq-impl-signed';

export default function ImplementerApp() {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('qq-impl-lang') as Lang) || 'en');
  const setLang = (l: Lang) => {
    localStorage.setItem('qq-impl-lang', l);
    setLangState(l);
  };
  const t = (k: Key) => DICT[k][lang === 'en' ? 0 : 1];
  return (
    <LangCtx.Provider value={{ lang, t, setLang }}>
      <PersonaGate want={['implementer']}>
        <Shell />
      </PersonaGate>
    </LangCtx.Provider>
  );
}

function LangSwitch() {
  const { lang, setLang } = useT();
  return (
    <div className="flex rounded-full bg-white/15 p-0.5 text-xs font-bold" role="group" aria-label="Language">
      {(['en', 'bm'] as Lang[]).map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} className={cx('min-h-8 rounded-full px-2.5', lang === l ? 'bg-white text-brand' : 'text-white')}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function OnlineToggle() {
  const online = useStore((s) => s.online);
  const setOnline = useStore((s) => s.setOnline);
  const { t } = useT();
  return (
    <button onClick={() => setOnline(!online)} className={cx('ml-1 inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 text-xs font-bold', online ? 'bg-[#2E7D4F] text-white' : 'bg-[#8A1C14] text-white')} aria-pressed={online} aria-label="Online / Offline">
      {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />} {online ? t('online') : t('offline')}
    </button>
  );
}

function Shell() {
  const [signed, setSigned] = useState(() => sessionStorage.getItem(SIGNED) === '1');
  const { t } = useT();
  const online = useStore((s) => s.online);
  const waiting = useStore((s) => s.uploadQueue.filter((q) => q.state !== 'done').length);
  if (!signed) return <SignIn onDone={() => { sessionStorage.setItem(SIGNED, '1'); setSigned(true); }} />;
  const tabs: NavItem[] = [
    { to: '/pelaksana', label: t('myAnimals'), icon: <Beef />, end: true },
    { to: '/pelaksana/laporan', label: t('report'), icon: <ClipboardList /> },
    { to: '/pelaksana/muatnaik', label: `${t('uploads')}${waiting ? ` (${waiting})` : ''}`, icon: <CloudUpload /> },
  ];
  const banner = !online ? (
    <div className="flex items-center gap-2 bg-[#8A1C14] px-4 py-2 text-sm font-semibold text-white" role="status">
      <CloudOff className="h-4 w-4 shrink-0" /> {t('offlineBanner')}
    </div>
  ) : null;
  return (
    <Routes>
      <Route element={<PhoneAppLayout tabs={tabs} title="" right={<><LangSwitch /><OnlineToggle /></>} banner={banner} />}>
        <Route index element={<AnimalsList />} />
        <Route path="haiwan/:tag" element={<AnimalDetail />} />
        <Route path="laporan" element={<ReportForm />} />
        <Route path="muatnaik" element={<UploadQueue />} />
        <Route path="*" element={<AnimalsList />} />
      </Route>
    </Routes>
  );
}

function SignIn({ onDone }: { onDone: () => void }) {
  const { t } = useT();
  const impl = useStore((s) => s.implementers.find((i) => i.id === DEMO_IMPLEMENTER_ID))!;
  const [id, setId] = useState(impl.email);
  const [pw, setPw] = useState('');
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand px-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6">
        <div className="flex items-center justify-between"><Logo small /><div className="rounded-full bg-brand p-0.5"><LangSwitch /></div></div>
        <h1 className="mt-6 text-2xl font-semibold">Field partner app</h1>
        <p className="text-sm text-ink-3">{impl.organisation}</p>
        <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); onDone(); }}>
          <Field label={t('emailPhone')} htmlFor="ie"><Input id="ie" value={id} onChange={(e) => setId(e.target.value)} /></Field>
          <Field label={t('password')} htmlFor="ipw" hint="Demo: any password works"><Input id="ipw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <Button type="submit" block size="lg">{t('signIn')}</Button>
        </form>
      </div>
    </div>
  );
}

function useMyAnimals() {
  const animals = useStore((s) => s.animals);
  const programmes = useStore((s) => s.programmes);
  return animals.filter((a) => a.implementerId === DEMO_IMPLEMENTER_ID && programmes.find((p) => p.id === a.programmeId)?.status === 'live');
}

function fillOf(tag: string) {
  return useStore.getState().bookings.reduce((n, b) => n + b.allocations.filter((a) => a.tag === tag).length, 0);
}

function AnimalsList() {
  const { t } = useT();
  const animals = useMyAnimals();
  const programmes = useStore((s) => s.programmes);
  const navigate = useNavigate();
  const [scan, setScan] = useState(false);
  const [filter, setFilter] = useState<AnimalStatus | ''>('');
  // newest activity first
  const sorted = [...animals].sort((a, b) => (b.history.at(-1)?.at ?? '').localeCompare(a.history.at(-1)?.at ?? ''));
  const list = sorted.filter((a) => !filter || a.status === filter);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{t('myAnimals')} <span className="text-ink-3">({animals.length})</span></h1>
        <Button size="sm" onClick={() => setScan(true)}><ScanLine className="h-4 w-4" /> {t('scanTag')}</Button>
      </div>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {(['', 'mengisi', 'sedia', 'disembelih', 'diagihkan'] as const).map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={cx('min-h-9 shrink-0 rounded-full border px-3 text-sm font-semibold', filter === s ? 'border-brand bg-brand text-white' : 'border-line bg-white')}>
            {s ? t(STATUS_KEY[s]) : t('allDone')} · {s ? animals.filter((a) => a.status === s).length : animals.length}
          </button>
        ))}
      </div>
      {!list.length && <EmptyState title="—" />}
      <ul className="space-y-2">
        {list.map((a) => (
          <li key={a.tag}>
            <Link to={`/pelaksana/haiwan/${a.tag}`} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 hover:border-brand">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-soft font-mono text-sm font-bold text-brand">{a.tag}</div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{a.type === 'kambing' ? 'Goat' : 'Cattle'} {a.tag}</p>
                <p className="truncate text-xs text-ink-3">{programmes.find((p) => p.id === a.programmeId)?.title} · {fillOf(a.tag)}/{a.capacity} {t('share')}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <AnimalChip status={a.status} />
                {a.media.some((m) => !m.uploaded) && <span className="text-[11px] font-semibold text-warn">{a.media.filter((m) => !m.uploaded).length} pending</span>}
              </div>
              <ChevronRight className="h-4 w-4 text-ink-3" />
            </Link>
          </li>
        ))}
      </ul>
      <ScanModal open={scan} onClose={() => setScan(false)} onFound={(tag) => { setScan(false); navigate(`/pelaksana/haiwan/${tag}`); }} candidates={sorted.filter((a) => a.status === 'sedia' || a.status === 'mengisi').map((a) => a.tag)} />
    </div>
  );
}

function ScanModal({ open, onClose, onFound, candidates }: { open: boolean; onClose: () => void; onFound: (tag: string) => void; candidates: string[] }) {
  const { t } = useT();
  const [found, setFound] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return setFound(null);
    const tm = setTimeout(() => setFound(candidates[0] ?? null), 1400);
    return () => clearTimeout(tm);
  }, [open, candidates]);
  return (
    <Modal open={open} onClose={onClose} title={t('scanTag')} size="sm">
      <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-2xl bg-[#111A14]">
        <div className="absolute inset-10 rounded-2xl border-2 border-dashed border-gold" />
        {!found ? (
          <div className="flex flex-col items-center gap-2 text-white/80"><Loader2 className="h-6 w-6 animate-spin" /><p className="text-sm">{t('camera')}</p></div>
        ) : (
          <div className="relative rounded-xl bg-gold px-5 py-3 font-mono text-2xl font-bold text-gold-ink">{found}</div>
        )}
      </div>
      {found && (
        <div className="mt-4 text-center">
          <p className="text-sm font-semibold text-brand">{t('detected')}: {found}</p>
          <Button className="mt-3" block onClick={() => onFound(found)}>{t('open')}</Button>
        </div>
      )}
    </Modal>
  );
}

function AnimalDetail() {
  const { tag } = useParams();
  const { t } = useT();
  const a = useStore((s) => s.animals.find((x) => x.tag === tag));
  const p = useStore((s) => s.programmes.find((x) => x.id === a?.programmeId));
  const bookings = useStore((s) => s.bookings);
  const queue = useStore(useShallow((s) => s.uploadQueue.filter((q) => q.tag === tag)));
  const setStatus = useStore((s) => s.setAnimalStatus);
  const addMedia = useStore((s) => s.addMedia);
  const online = useStore((s) => s.online);
  const [names, setNames] = useState(false);
  if (!a || !p) return <EmptyState title="Animal not found" action={<Link to="/pelaksana" className="font-semibold text-brand">Back</Link>} />;
  const list = bookings.flatMap((b) => b.allocations.map((al, i) => ({ al, name: b.names[i] })).filter((x) => x.al.tag === a.tag)).sort((x, y) => x.al.shareNo - y.al.shareNo);
  const flow: AnimalStatus[] = ['sedia', 'disembelih', 'diagihkan'];
  const idx = ['mengisi', ...flow].indexOf(a.status);
  return (
    <div className="space-y-4">
      <Link to="/pelaksana" className="text-sm font-semibold text-ink-3">{t('myAnimals')}</Link>
      <div className="rounded-[20px] bg-brand p-4 text-white">
        <p className="text-sm text-white/70">{p.title}</p>
        <p className="font-mono text-3xl font-bold">{a.tag}</p>
        <p className="text-sm">{a.type === 'kambing' ? 'Goat' : 'Cattle'} · {list.length}/{a.capacity} {t('share')}</p>
      </div>
      <Button block variant="outline" onClick={() => setNames(true)}><ListOrdered className="h-4 w-4" /> {t('viewNames')}</Button>
      <Card className="p-4">
        <p className="mb-3 text-sm font-semibold">{t('status')}</p>
        <div className="grid grid-cols-3 gap-2">
          {flow.map((s, i) => {
            const done = idx > i;
            const active = idx === i + 1;
            const next = idx === i || (a.status === 'mengisi' && s === 'disembelih');
            return (
              <button
                key={s}
                disabled={!next && !active}
                onClick={() => {
                  if (!next) return;
                  setStatus(a.tag, s, 'Pelaksana');
                  toast({ title: `${a.tag}: ${t(STATUS_KEY[s])}`, body: online ? 'Participants notified' : t('queuedNote') });
                }}
                className={cx(
                  'flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border text-sm font-bold',
                  done && 'border-brand bg-ok-bg text-brand',
                  active && 'border-brand bg-brand text-white',
                  next && 'border-gold bg-[#FBF3E1] text-warn hover:brightness-95',
                  !done && !active && !next && 'border-line text-ink-3 opacity-60',
                )}
              >
                {(done || active) && <CheckCircle2 className="h-4 w-4" />}
                {t(STATUS_KEY[s])}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-ink-3">Ready → Slaughtered → Distributed</p>
      </Card>
      <Card className="p-4">
        <p className="mb-3 text-sm font-semibold">{t('media')} ({a.media.length})</p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="primary" onClick={() => addMedia(a.tag, 'video')}><Video className="h-4 w-4" /> {t('recordVideo')}</Button>
          <Button variant="outline" onClick={() => addMedia(a.tag, 'photo')}><Camera className="h-4 w-4" /> {t('takePhoto')}</Button>
        </div>
        <ul className="mt-3 space-y-2">
          {a.media.map((m) => {
            const q = queue.find((x) => x.mediaId === m.id);
            return (
              <li key={m.id} className="rounded-xl bg-cream px-3 py-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">{m.kind === 'video' ? <Video className="h-4 w-4" /> : <Camera className="h-4 w-4" />}{q?.label ?? m.label}</span>
                  <QueueState state={m.uploaded ? 'done' : q?.state ?? 'waiting'} />
                </div>
                {q && !m.uploaded && <Progress value={q.progress} className="mt-2" />}
              </li>
            );
          })}
        </ul>
      </Card>
      <Modal open={names} onClose={() => setNames(false)} title={`${t('namesFor')} ${a.tag}`}>
        <ol className="space-y-2">
          {Array.from({ length: a.capacity }).map((_, i) => {
            const n = list.find((x) => x.al.shareNo === i + 1);
            return <li key={i} className="flex gap-3 rounded-xl bg-cream px-3 py-2.5"><span className="font-bold">{i + 1}.</span><span className="font-medium">{n?.name ?? '—'}</span></li>;
          })}
        </ol>
      </Modal>
    </div>
  );
}

function AnimalChip({ status }: { status: AnimalStatus }) {
  const { t } = useT();
  const tone = status === 'mengisi' ? 'warn' : status === 'sedia' ? 'info' : 'ok';
  return <Badge tone={tone}>{t(STATUS_KEY[status])}</Badge>;
}

function QueueState({ state }: { state: 'waiting' | 'uploading' | 'done' }) {
  const { t } = useT();
  if (state === 'done') return <Badge tone="ok"><CheckCircle2 className="h-3 w-3" /> {t('done')}</Badge>;
  if (state === 'uploading') return <Badge tone="info"><Loader2 className="h-3 w-3 animate-spin" /> {t('uploading')}</Badge>;
  return <Badge tone="warn"><CloudOff className="h-3 w-3" /> {t('waiting')}</Badge>;
}

function UploadQueue() {
  const { t } = useT();
  const queue = useStore((s) => s.uploadQueue);
  const online = useStore((s) => s.online);
  const list = [...queue].reverse();
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t('queue')}</h1>
      {!online && <Notice tone="warn" icon={<WifiOff className="h-5 w-5" />}>{t('offlineBanner')}</Notice>}
      {!list.length && <EmptyState title={t('noQueue')} icon={<Upload className="h-6 w-6" />} />}
      <ul className="space-y-2">
        {list.map((q) => (
          <li key={q.id} className="rounded-2xl border border-line bg-white p-3">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-2 font-medium">
                {q.kind === 'video' ? <Video className="h-4 w-4 shrink-0" /> : q.kind === 'photo' ? <Camera className="h-4 w-4 shrink-0" /> : <ClipboardList className="h-4 w-4 shrink-0" />}
                <span className="truncate">{q.label}</span>
              </span>
              <QueueState state={q.state} />
            </div>
            <Progress value={q.progress} className="mt-2" tone={q.state === 'done' ? 'brand' : 'gold'} />
            <p className="mt-1 text-right text-xs text-ink-3">{q.progress}%</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReportForm() {
  const { t } = useT();
  const animals = useMyAnimals();
  const programmes = useStore(useShallow((s) => s.programmes.filter((p) => animals.some((a) => a.programmeId === p.id))));
  const submit = useStore((s) => s.submitReport);
  const online = useStore((s) => s.online);
  const navigate = useNavigate();
  const [pid, setPid] = useState(programmes[0]?.id ?? '');
  const eligible = animals.filter((a) => a.programmeId === pid && (a.status === 'disembelih' || a.status === 'sedia'));
  const [f, setF] = useState({ location: '', date: new Date().toISOString().slice(0, 10), families: 120, packs: 130, notes: '' });
  const [tags, setTags] = useState<string[]>([]);
  const [photos, setPhotos] = useState(0);
  const valid = f.location.length > 2 && tags.length > 0 && photos >= 3;
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t('distReport')}</h1>
      {programmes.length > 1 && (
        <Field label={t('programme')} htmlFor="rp"><Select id="rp" value={pid} onChange={(e) => { setPid(e.target.value); setTags([]); }}>{programmes.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</Select></Field>
      )}
      <Field label={t('location')} htmlFor="rl"><Input id="rl" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} placeholder="e.g. Kampong Trea village" /></Field>
      <div className="grid grid-cols-3 gap-2">
        <Field label={t('date')} htmlFor="rd"><Input id="rd" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label={t('families')} htmlFor="rf"><Input id="rf" type="number" inputMode="numeric" value={f.families} onChange={(e) => setF({ ...f, families: Number(e.target.value) })} /></Field>
        <Field label={t('packs')} htmlFor="rk"><Input id="rk" type="number" inputMode="numeric" value={f.packs} onChange={(e) => setF({ ...f, packs: Number(e.target.value) })} /></Field>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold">{t('animalsInvolved')}</p>
        <div className="flex flex-wrap gap-2">
          {eligible.map((a) => (
            <button key={a.tag} onClick={() => setTags(tags.includes(a.tag) ? tags.filter((x) => x !== a.tag) : [...tags, a.tag])} aria-pressed={tags.includes(a.tag)} className={cx('min-h-10 rounded-full border px-3 font-mono text-sm font-bold', tags.includes(a.tag) ? 'border-brand bg-brand text-white' : 'border-line bg-white')}>
              {a.tag}{a.status === 'disembelih' ? ' · S' : ''}
            </button>
          ))}
          {!eligible.length && <p className="text-sm text-ink-3">—</p>}
        </div>
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold">{t('photos')} ({photos}/5)</p>
          <div className="flex items-center gap-2">
            <button aria-label="Remove photo" className="flex h-10 w-10 items-center justify-center rounded-full border border-line" onClick={() => setPhotos(Math.max(0, photos - 1))}><Minus className="h-4 w-4" /></button>
            <button aria-label="Add photo" className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white" onClick={() => setPhotos(Math.min(5, photos + 1))}><Plus className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className={cx('flex aspect-square items-center justify-center rounded-xl border', i < photos ? 'border-brand bg-ok-bg text-brand' : 'border-dashed border-line text-ink-3')}><Camera className="h-5 w-5" /></div>
          ))}
        </div>
        <p className="mt-2 rounded-xl bg-warn-bg p-3 text-xs text-warn">{t('photoGuide')}</p>
      </div>
      <Field label={t('notes')} htmlFor="rn"><Textarea id="rn" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
      <Button block size="lg" disabled={!valid} onClick={() => {
        submit({ programmeId: pid, location: f.location, date: new Date(f.date).toISOString(), families: f.families, packs: f.packs, animalTags: tags, photos, submittedBy: DEMO_IMPLEMENTER_ID, notes: f.notes || undefined });
        toast({ title: online ? 'Report uploading' : 'Report saved on phone', body: online ? undefined : t('queuedNote'), tone: online ? 'ok' : 'info' });
        navigate('/pelaksana/muatnaik');
      }}>{t('submit')}</Button>
      {!valid && <p className="text-center text-xs text-ink-3">Location, at least 1 animal and 3 photos required.</p>}
    </div>
  );
}


