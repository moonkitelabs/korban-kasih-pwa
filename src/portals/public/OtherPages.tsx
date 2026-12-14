import { useShallow } from 'zustand/react/shallow';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertOctagon, ArrowRight, BadgeCheck, Building2, Check, FileCheck2, Landmark, MapPin, MessageCircle, Search, ShieldCheck, Users } from 'lucide-react';
import { useStore, toast } from '@/store/store';
import { useListedProgrammes } from '@/store/selectors';
import { AntiScamNotice, Badge, Button, Card, Collapse, EmptyState, Field, ImagePlaceholder, Input, LinkButton, Notice, SampleTag, Tabs, Textarea, VerifiedBadge } from '@/components/ui';
import { Modal } from '@/components/overlays';
import { FAQ, ProgrammeCard } from './shared';
import { ORG_TYPE_LABEL } from '@/lib/labels';
import { maskPhone } from '@/lib/ids';
import { num } from '@/lib/money';
import { BRAND_ADDRESS, BRAND_COMPANY, SUPPORT_EMAIL } from '@/brand';

/* ---------------- Organiser public page ---------------- */
export function OrganiserPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const org = useStore((s) => s.organisers.find((o) => o.slug === slug));
  const trackClick = useStore((s) => s.trackClick);
  const setAttribution = useStore((s) => s.setAttribution);
  const listed = useListedProgrammes();
  const done = useRef(false);
  useEffect(() => {
    const l = params.get('l');
    if (l && !done.current) {
      done.current = true;
      trackClick(l);
      setAttribution({ linkId: l, agentCode: undefined });
    }
  }, [params, trackClick, setAttribution]);
  if (!org || org.status !== 'approved')
    return <div className="mx-auto max-w-xl px-4 py-16"><EmptyState title="Penganjur tidak dijumpai" sub="Penganjur ini belum disahkan atau pautan tidak sah." action={<LinkButton to="/senarai-penganjur">Senarai penganjur</LinkButton>} /></div>;
  const progs = listed.filter((p) => p.organiserId === org.id);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="grid gap-6 rounded-[24px] border border-line bg-white p-6 md:grid-cols-[auto_1fr_auto] md:items-center md:p-8">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-soft font-display text-2xl font-bold text-brand">
          {org.type === 'masjid' ? <Building2 className="h-9 w-9" /> : org.shortName.split(' ').map((w) => w[0]).slice(0, 2).join('')}
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-ink-3">{ORG_TYPE_LABEL[org.type]}</p>
          <h1 className="text-3xl font-semibold">{org.name}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-3"><MapPin className="h-4 w-4" /> {org.address}, {org.state}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <VerifiedBadge />
            <Badge>No. daftar {org.regNo}</Badge>
            {org.licenceNo && <Badge>Lesen kutipan {org.licenceNo}</Badge>}
          </div>
        </div>
        <LinkButton to={progs[0] ? `/p/${progs[0].slug}` : '/program'}>Tempah sekarang</LinkButton>
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_320px]">
        <div>
          <h2 className="text-xl font-semibold">Tentang</h2>
          <p className="mt-2 leading-relaxed text-ink-2">{org.description}</p>
          <h2 className="mt-8 text-xl font-semibold">Program oleh {org.shortName}</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {progs.map((p) => <ProgrammeCard key={p.id} p={p} />)}
          </div>
          {!progs.length && <EmptyState title="Tiada program dibuka buat masa ini" />}
        </div>
        <div className="space-y-4">
          <Card>
            <p className="mb-3 flex items-center gap-2 font-semibold"><FileCheck2 className="h-5 w-5 text-brand" /> Dokumen disahkan</p>
            <ul className="space-y-2 text-sm">
              {org.documents.map((d) => (
                <li key={d.id} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> {d.name}
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <div className="mb-3 flex items-center justify-between"><p className="font-semibold">Qurban 1447H / 2026</p><SampleTag /></div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div><p className="tabular text-xl font-bold text-brand">{num(org.pastStats.animals)}</p><p className="text-xs text-ink-3">haiwan</p></div>
              <div><p className="tabular text-xl font-bold text-brand">{num(org.pastStats.villages)}</p><p className="text-xs text-ink-3">kampung</p></div>
              <div><p className="tabular text-xl font-bold text-brand">{num(org.pastStats.families)}</p><p className="text-xs text-ink-3">keluarga</p></div>
            </div>
          </Card>
          <AntiScamNotice compact />
        </div>
      </div>
    </div>
  );
}

/* ---------------- Verified organisers list ---------------- */
export function OrganisersList() {
  const orgs = useStore(useShallow((s) => s.organisers.filter((o) => o.status === 'approved' && o.type !== 'angkasa')));
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-semibold">Penganjur disahkan</h1>
      <p className="mt-1 text-ink-3">Setiap penganjur menghantar dokumen pendaftaran, lesen dan akaun bank untuk disemak sebelum disiarkan.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {orgs.map((o) => (
          <Link key={o.id} to={`/o/${o.slug}`} className="rounded-[20px] border border-line bg-white p-5 hover:border-brand">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">{ORG_TYPE_LABEL[o.type]}</p>
            <p className="mt-1 text-lg font-semibold">{o.name}</p>
            <p className="text-sm text-ink-3">{o.state}</p>
            <div className="mt-3"><VerifiedBadge small /></div>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Koperasi landing ---------------- */
export function KoperasiLanding() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const k = useStore((s) => s.koperasi.find((x) => x.slug === slug));
  const prog = useStore((s) => s.programmes.find((p) => p.stream === 'angkasa' && p.status === 'live'));
  const setAttribution = useStore((s) => s.setAttribution);
  const trackClick = useStore((s) => s.trackClick);
  const done = useRef(false);
  useEffect(() => {
    if (k && !done.current) {
      done.current = true;
      setAttribution({ koperasiId: k.id, agentCode: undefined, linkId: `lnk_${k.id}` });
      trackClick(`lnk_${k.id}`);
    }
  }, [k, setAttribution, trackClick]);
  if (!k || !prog) return <div className="mx-auto max-w-xl px-4 py-16"><EmptyState title="Koperasi tidak dijumpai" action={<LinkButton to="/">Ke laman utama</LinkButton>} /></div>;
  const monthly = Math.floor((prog.packages[0].price / 6) * 100) / 100;
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="overflow-hidden rounded-[28px] bg-brand text-white">
        <div className="grid gap-6 p-6 md:grid-cols-[1.3fr_1fr] md:p-10">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold">
              <Landmark className="h-4 w-4 text-gold" /> {k.name} · ahli ANGKASA
            </div>
            <h1 className="text-3xl font-bold leading-tight text-white md:text-[44px]">Program qurban ahli {k.shortName}</h1>
            <p className="mt-3 text-white/80">Tunaikan qurban 1448H bersama rakan koperasi. Khas untuk ahli berdaftar, bayar penuh atau ansuran dari serendah RM {monthly.toFixed(2)} sebulan.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" variant="gold" onClick={() => navigate(`/tempah/${prog.slug}`)}>
                Sahkan keahlian & tempah <ArrowRight className="h-5 w-5" />
              </Button>
            </div>
          </div>
          <ImagePlaceholder label={`Logo ${k.shortName}`} className="aspect-[4/3]" tone="gold" />
        </div>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[
          { t: '1/7 bahagian lembu', d: 'RM 750 seorang' },
          { t: 'Ansuran 3, 6 atau 10 bulan', d: 'DuitNow AutoDebit atau potongan gaji (BPA)' },
          { t: 'Bukti untuk setiap nama', d: 'Video, laporan agihan dan sijil digital' },
        ].map((x) => (
          <Card key={x.t}>
            <p className="font-semibold">{x.t}</p>
            <p className="text-sm text-ink-3">{x.d}</p>
          </Card>
        ))}
      </div>
      <Notice tone="info" className="mt-6" title="Cara pengesahan">Masukkan No. KP atau No. ahli anda, kemudian kod OTP yang dihantar ke e-mel berdaftar dengan koperasi. Tiada dalam senarai? Hubungi pejabat {k.shortName}.</Notice>
      <AntiScamNotice className="mt-4" compact />
    </div>
  );
}

/* ---------------- Agent check ---------------- */
export function AgentCheck() {
  const agents = useStore((s) => s.agents);
  const orgs = useStore((s) => s.organisers);
  const addComplaint = useStore((s) => s.addComplaint);
  const wa = useStore((s) => s.platform.whatsapp);
  const [q, setQ] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [report, setReport] = useState(false);
  const [detail, setDetail] = useState('');
  const [phone, setPhone] = useState('');
  const check = () => {
    const v = q.trim().toUpperCase();
    const digits = v.replace(/\D/g, '');
    const a = agents.find((x) => x.code === v || (digits.length >= 9 && x.phone.replace(/\D/g, '').endsWith(digits.slice(-9))));
    setResult(a ? a.code : `?${v}`);
  };
  const agent = result && !result.startsWith('?') ? agents.find((a) => a.code === result) : undefined;
  const valid = agent?.status === 'active';
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-ok-bg text-brand"><ShieldCheck className="h-7 w-7" /></div>
        <h1 className="mt-4 text-3xl font-semibold">Semak ejen</h1>
        <p className="mt-1 text-ink-3">Pastikan ejen yang menghubungi anda berdaftar dan aktif sebelum membuat tempahan.</p>
      </div>
      <Card className="mt-6">
        <form onSubmit={(e) => { e.preventDefault(); check(); }} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Field label="Kod ejen atau no. telefon" htmlFor="ac" className="flex-1" hint="Demo: cuba AMIN (aktif) atau FAIZ (digantung)">
            <Input id="ac" value={q} onChange={(e) => setQ(e.target.value)} placeholder="cth. AMIN atau 012-334 8812" />
          </Field>
          <Button type="submit" disabled={q.trim().length < 3} className="sm:mb-[22px]"><Search className="h-4 w-4" /> Semak</Button>
        </form>
      </Card>
      {result && (
        <div className="anim-fade mt-5">
          {valid && agent ? (
            <div className="rounded-[20px] border border-[#C5DCCB] bg-ok-bg p-5">
              <p className="flex items-center gap-2 text-lg font-bold text-brand"><BadgeCheck className="h-6 w-6" /> Berdaftar & aktif</p>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div><dt className="text-ink-3">Nama</dt><dd className="font-semibold">{agent.name}</dd></div>
                <div><dt className="text-ink-3">Kod ejen</dt><dd className="font-semibold">{agent.code}</dd></div>
                <div><dt className="text-ink-3">Telefon</dt><dd className="font-semibold">{maskPhone(agent.phone)}</dd></div>
                <div><dt className="text-ink-3">Mewakili</dt><dd className="font-semibold">{agent.platformLevel ? 'Platform (semua penganjur)' : agent.organiserLinks.filter((l) => l.status === 'approved').map((l) => orgs.find((o) => o.id === l.organiserId)?.name).join(', ')}</dd></div>
              </dl>
              <p className="mt-3 text-sm text-ink-2">Walaupun ejen sah, bayar <strong>hanya</strong> melalui pautan bayaran rasmi. Ejen tidak boleh menerima tunai atau pindahan wang.</p>
            </div>
          ) : (
            <div className="rounded-[20px] border border-bad-line bg-bad-bg p-5 text-bad">
              <p className="flex items-center gap-2 text-lg font-bold"><AlertOctagon className="h-6 w-6" /> {agent ? 'Ejen digantung' : 'Tidak sah'}</p>
              <p className="mt-2 text-sm">
                {agent ? `Kod ${agent.code} telah digantung dan tidak lagi mewakili mana-mana penganjur.` : `Tiada ejen berdaftar dengan kod atau nombor "${result.slice(1)}".`} Jangan buat sebarang bayaran kepada individu ini.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="danger" onClick={() => setReport(true)}>Laporkan</Button>
                <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Saya ingin melaporkan ejen ${agent?.code ?? result.slice(1)}.`)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-bad-line bg-white px-5 text-[15px] font-semibold text-bad hover:bg-bad-bg">
                  <MessageCircle className="h-4 w-4" /> Laporkan di WhatsApp
                </a>
              </div>
            </div>
          )}
        </div>
      )}
      <AntiScamNotice className="mt-6" />
      <Modal
        open={report}
        onClose={() => setReport(false)}
        title="Laporkan ejen"
        footer={
          <>
            <Button variant="ghost" onClick={() => setReport(false)}>Batal</Button>
            <Button
              variant="danger"
              onClick={() => {
                const code = agent?.code ?? result!.slice(1);
                addComplaint({ type: 'ejen_palsu', subject: `Laporan ejen ${code}`, detail: detail || `Pelapor menyemak kod ${code} dan mendapati ia tidak sah/digantung.`, agentCode: code, reporterPhone: phone || undefined });
                setReport(false);
                setDetail('');
                toast({ title: 'Laporan dihantar', body: 'Pasukan platform akan menyiasat. Terima kasih.' });
              }}
            >
              Hantar laporan
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Apa yang berlaku?" htmlFor="rd"><Textarea id="rd" value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="cth. Diminta pindah wang ke akaun peribadi" /></Field>
          <Field label="No. telefon anda (pilihan)" htmlFor="rp"><Input id="rp" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        </div>
      </Modal>
    </div>
  );
}

/* ---------------- Static pages ---------------- */
export function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-semibold">Soalan lazim</h1>
      <div className="mt-6 rounded-[20px] border border-line bg-white px-5">
        {FAQ.map((f, i) => <Collapse key={f.q} title={f.q} defaultOpen={i === 0}>{f.a}</Collapse>)}
      </div>
    </div>
  );
}

const POLICIES: Record<string, { title: string; body: string[] }> = {
  privasi: {
    title: 'Notis privasi (PDPA)',
    body: [
      'Kami mengumpul nama, nombor telefon, e-mel dan nama peserta qurban semata-mata untuk memproses tempahan, menghantar resit dan mengemas kini status qurban anda.',
      'Data peribadi dikongsi dengan penganjur yang anda pilih dan pelaksana yang dilantik bagi tujuan melaksanakan qurban dan mencetak senarai lafaz.',
      'Data ahli koperasi diperoleh daripada koperasi anda melalui Biro Angkasa untuk tujuan pengesahan keahlian sahaja.',
      'Anda berhak meminta akses, pembetulan atau pemadaman data dengan menghubungi kami.',
    ],
  },
  terma: {
    title: 'Terma penggunaan',
    body: [
      'Platform menyediakan perkhidmatan teknologi dan halaman bayaran. Pelaksanaan qurban adalah tanggungjawab penganjur yang berdaftar melalui akad wakalah.',
      'Yuran platform ditolak daripada setiap transaksi sebelum penyelesaian kepada penganjur, seperti yang dinyatakan dalam perjanjian penganjur.',
      'Ejen tidak dibenarkan menerima tunai atau pindahan wang. Pelanggaran akan menyebabkan penggantungan serta-merta.',
    ],
  },
  pemulangan: {
    title: 'Polisi pemulangan',
    body: [
      'Pembatalan sebelum nama dilafazkan dan sebelum tarikh tutup program boleh dipertimbangkan untuk pemulangan, ditolak caj gerbang pembayaran.',
      'Selepas haiwan disembelih, tiada pemulangan boleh dibuat.',
      'Bagi pelan ansuran, jika bayaran penuh tidak diterima sebelum tarikh akhir, polisi Biro Angkasa terpakai (keputusan perniagaan belum dimuktamadkan).',
    ],
  },
};

export function PolicyPage() {
  const { doc = 'privasi' } = useParams();
  const navigate = useNavigate();
  const d = POLICIES[doc] ?? POLICIES.privasi;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Tabs value={doc in POLICIES ? doc : 'privasi'} onChange={(v) => navigate(`/polisi/${v}`)} items={[{ value: 'privasi', label: 'Privasi (PDPA)' }, { value: 'terma', label: 'Terma' }, { value: 'pemulangan', label: 'Pemulangan' }]} />
      <h1 className="mt-6 text-3xl font-semibold">{d.title}</h1>
      <Notice tone="warn" className="mt-4">Templat, perlu semakan peguam. Teks ini adalah contoh untuk prototaip.</Notice>
      <div className="mt-6 space-y-4 leading-relaxed text-ink-2">
        {d.body.map((p, i) => <p key={i}>{i + 1}. {p}</p>)}
      </div>
    </div>
  );
}

export function AboutPage() {
  const brand = useStore((s) => s.platform.brandName);
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-semibold">Tentang {brand}</h1>
      <p className="mt-4 leading-relaxed text-ink-2">
        {brand} ialah platform qurban berbilang penganjur. Yayasan, NGO, qariah masjid dan Biro Angkasa menjalankan program mereka di sini, manakala orang ramai dan ahli koperasi menempah dan membayar melalui satu halaman bayaran rasmi.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          { icon: <ShieldCheck className="h-5 w-5" />, t: 'Amanah', d: 'Penganjur disemak sebelum disiarkan.' },
          { icon: <FileCheck2 className="h-5 w-5" />, t: 'Bukti', d: 'Video, laporan dan sijil untuk setiap nama.' },
          { icon: <Users className="h-5 w-5" />, t: 'Komuniti', d: 'Masjid, koperasi dan ejen berkongsi pautan sendiri.' },
        ].map((x) => (
          <Card key={x.t}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ok-bg text-brand">{x.icon}</span>
            <p className="mt-3 font-semibold">{x.t}</p>
            <p className="text-sm text-ink-3">{x.d}</p>
          </Card>
        ))}
      </div>
      <Card className="mt-6 text-sm text-ink-2">
        <p className="font-semibold text-ink">Maklumat syarikat</p>
        <p className="mt-1">{BRAND_COMPANY}</p>
        <p>{BRAND_ADDRESS}</p>
        <p>{SUPPORT_EMAIL}</p>
      </Card>
    </div>
  );
}
