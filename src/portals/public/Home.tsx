import { useShallow } from 'zustand/react/shallow';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Building2, CreditCard, FileCheck2, Globe2, HandHeart, Home as HomeIcon, Landmark, MapPinned, PlayCircle, ShieldCheck, Users, Video } from 'lucide-react';
import { useStore } from '@/store/store';
import { useListedProgrammes } from '@/store/selectors';
import { AntiScamNotice, Collapse, ImagePlaceholder, LinkButton } from '@/components/ui';
import { FAQ, ProgrammeCard, SectionTitle, StatCounter } from './shared';
import { HIJRI_LABEL } from '@/brand';
import { SampleTag } from '@/components/ui';

export default function Home() {
  const programmes = useListedProgrammes();
  const organisers = useStore(useShallow((s) => s.organisers.filter((o) => o.status === 'approved')));
  const brand = useStore((s) => s.platform.brandName);
  const loc = useLocation();
  useEffect(() => {
    if (loc.hash) document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
  }, [loc.hash]);

  const featured = ['kemboja-2027', 'al-falah-2027', 'amal-bangladesh-2027', 'ihsan-tanzania-2027']
    .map((s) => programmes.find((p) => p.slug === s))
    .filter(Boolean)
    .concat(programmes.filter((p) => !['kemboja-2027', 'al-falah-2027', 'amal-bangladesh-2027', 'ihsan-tanzania-2027', 'angkasa-2027'].includes(p.slug)))
    .slice(0, 6);

  const streams = [
    { icon: <Globe2 className="h-6 w-6" />, title: 'Luar negara', text: 'Qurban di Kemboja, Bangladesh dan Tanzania oleh yayasan & NGO berdaftar. Video mengikut tag haiwan.', to: '/program?aliran=luar_negara', cta: 'Lihat program luar negara' },
    { icon: <Landmark className="h-6 w-6" />, title: 'Ahli koperasi ANGKASA', text: 'Khas untuk ahli koperasi berdaftar. Bayar penuh atau ansuran bulanan sehingga 10 bulan.', to: '/program?aliran=angkasa', cta: 'Untuk ahli koperasi' },
    { icon: <HomeIcon className="h-6 w-6" />, title: 'Komuniti masjid', text: 'Sertai qurban qariah masjid berhampiran anda. Saksikan sembelihan dan ambil 1/3 bahagian daging.', to: '/program?aliran=komuniti', cta: 'Cari masjid berhampiran' },
  ];

  return (
    <div>
      {/* HERO */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 md:grid-cols-[1.1fr_1fr] md:pt-16">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#FBF3E1] px-3 py-1 text-sm font-semibold text-warn ring-1 ring-gold/40">
            <span className="h-2 w-2 rounded-full bg-gold" /> Tempahan {HIJRI_LABEL} kini dibuka
          </p>
          <h1 className="text-[40px] font-bold leading-[1.05] text-brand-dark md:text-[56px]">Qurban dengan amanah, dengan bukti</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-2">
            Pilih penganjur yang disahkan, bayar melalui halaman rasmi, dan terima video sembelihan, laporan agihan serta sijil digital untuk setiap nama.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <LinkButton to="/program" size="lg">
              Tempah sekarang <ArrowRight className="h-5 w-5" />
            </LinkButton>
            <LinkButton to="/semak-ejen" size="lg" variant="outline">
              <ShieldCheck className="h-5 w-5" /> Semak ejen
            </LinkButton>
          </div>
          <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-ink-2">
            <li className="flex items-center gap-2"><BadgeCheck className="h-5 w-5 text-brand" /> Penganjur disahkan</li>
            <li className="flex items-center gap-2"><CreditCard className="h-5 w-5 text-brand" /> FPX & kad, bayaran rasmi</li>
            <li className="flex items-center gap-2"><Video className="h-5 w-5 text-brand" /> Video mengikut tag</li>
          </ul>
        </div>
        <div className="relative">
          <ImagePlaceholder label="Video sembelihan" className="aspect-[4/3.4] rounded-[28px]" icon={<PlayCircle className="h-10 w-10" />} />
          <div className="absolute -bottom-6 left-4 right-4 rounded-2xl border border-line bg-white p-4 shadow-xl md:-left-8 md:right-auto md:w-80">
            <p className="text-xs font-semibold text-ink-3">QQ27-0142 · Qurban Kemboja</p>
            <div className="mt-2 space-y-2 text-sm">
              {[
                ['Dibayar', true],
                ['Lembu L-012 · 7/7 penuh', true],
                ['Disembelih · video tersedia', true],
                ['Diagihkan · 240 keluarga', false],
              ].map(([t, done]) => (
                <div key={String(t)} className="flex items-center gap-2">
                  <span className={done ? 'h-4 w-4 rounded-full bg-brand' : 'h-4 w-4 rounded-full border-2 border-gold'} />
                  <span className={done ? 'font-medium' : 'text-ink-3'}>{t}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* STREAMS */}
      <section className="mx-auto max-w-6xl px-4 pt-10">
        <div className="grid gap-4 md:grid-cols-3">
          {streams.map((s) => (
            <div key={s.title} className="flex flex-col rounded-[20px] border border-line bg-white p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ok-bg text-brand">{s.icon}</div>
              <h2 className="mt-4 text-xl font-semibold">{s.title}</h2>
              <p className="mt-2 flex-1 text-ink-3">{s.text}</p>
              <LinkButton to={s.to} variant="outline" className="mt-5 self-start">
                {s.cta} <ArrowRight className="h-4 w-4" />
              </LinkButton>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle eyebrow="Program pilihan" title="Program qurban yang sedang dibuka" />
          <Link to="/program" className="mb-8 inline-flex items-center gap-1 font-semibold text-brand hover:underline">
            Lihat semua program <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => (
            <ProgrammeCard key={p!.id} p={p!} />
          ))}
        </div>
      </section>

      {/* HOW */}
      <section id="cara" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-20">
        <SectionTitle eyebrow="Cara ia berfungsi" title="Empat langkah, satu pautan semakan" center sub="Setiap tempahan mempunyai pautan semakan peribadi. Tiada log masuk diperlukan." />
        <ol className="grid gap-4 md:grid-cols-4">
          {[
            { icon: <MapPinned className="h-6 w-6" />, t: 'Pilih program', d: 'Bandingkan penganjur disahkan, lokasi, harga dan kuota.' },
            { icon: <CreditCard className="h-6 w-6" />, t: 'Bayar', d: 'Bayar melalui halaman bayaran rasmi dengan FPX atau kad.' },
            { icon: <Video className="h-6 w-6" />, t: 'Sembelihan', d: 'Haiwan ditag, nama dilafazkan, video dirakam mengikut tag.' },
            { icon: <FileCheck2 className="h-6 w-6" />, t: 'Terima bukti', d: 'Laporan agihan dan sijil digital untuk setiap nama.' },
          ].map((s, i) => (
            <li key={s.t} className="relative rounded-[20px] border border-line bg-white p-5">
              <span className="absolute right-4 top-4 font-display text-4xl font-bold text-soft">{i + 1}</span>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">{s.icon}</div>
              <h3 className="mt-4 text-lg font-semibold">{s.t}</h3>
              <p className="mt-1 text-sm text-ink-3">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* LAST YEAR */}
      <section className="mt-20 bg-brand py-16 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="mb-2 text-sm font-bold uppercase tracking-wider text-gold">Qurban tahun lepas</p>
              <h2 className="text-[28px] font-semibold leading-tight text-white md:text-4xl">Bukti daripada 1447H / 2026</h2>
            </div>
            <span className="rounded-md border border-dashed border-gold px-2 py-1 text-xs font-semibold uppercase tracking-wide text-gold">Angka contoh</span>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCounter value="1,373" label="ekor haiwan disembelih" icon={<HandHeart className="h-5 w-5" />} />
            <StatCounter value="86" label="kampung & qariah" icon={<MapPinned className="h-5 w-5" />} />
            <StatCounter value="26,400" label="keluarga menerima daging" icon={<Users className="h-5 w-5" />} />
            <StatCounter value="9,612" label="sijil digital dihantar" icon={<FileCheck2 className="h-5 w-5" />} />
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            {['Agihan di Kampong Cham', 'Sembelihan di Sylhet', 'Qariah Masjid Al-Falah', 'Agihan di Tanga'].map((l) => (
              <ImagePlaceholder key={l} label={l} className="aspect-square" tone="cream" />
            ))}
          </div>
        </div>
      </section>

      {/* ORGANISERS */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <SectionTitle eyebrow="Penganjur disahkan" title="Setiap penganjur disemak sebelum disiarkan" sub="Dokumen pendaftaran, lesen kutipan dan akaun bank disahkan oleh pasukan platform." />
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
          {organisers.map((o) => (
            <Link key={o.id} to={`/o/${o.slug}`} className="flex min-w-[240px] items-center gap-3 rounded-2xl border border-line bg-white p-3 hover:border-brand">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft font-display font-bold text-brand">
                {o.type === 'masjid' ? <Building2 className="h-5 w-5" /> : o.shortName.split(' ').map((w) => w[0]).slice(0, 2).join('')}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{o.name}</p>
                <p className="flex items-center gap-1 text-xs font-semibold text-brand">
                  <BadgeCheck className="h-3.5 w-3.5" /> Disahkan
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ANTI SCAM + FAQ */}
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pt-16 md:grid-cols-[1fr_1.3fr]">
        <div>
          <SectionTitle eyebrow="Keselamatan" title="Lindungi diri anda daripada penipuan" />
          <AntiScamNotice />
          <ul className="mt-4 space-y-2 text-sm text-ink-2">
            <li>· Semua bayaran hanya melalui halaman bayaran {brand}.</li>
            <li>· Ejen sah boleh disemak di halaman <Link to="/semak-ejen" className="font-semibold text-brand underline">Semak ejen</Link>.</li>
            <li>· Nama penerima rasmi dipaparkan sebelum anda membayar.</li>
          </ul>
        </div>
        <div>
          <SectionTitle eyebrow="Soalan lazim" title="Soalan yang kerap ditanya" />
          <div className="rounded-[20px] border border-line bg-white px-5">
            {FAQ.slice(0, 5).map((f) => (
              <Collapse key={f.q} title={f.q}>
                {f.a}
              </Collapse>
            ))}
          </div>
          <Link to="/soalan-lazim" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
            Semua soalan lazim <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
      <div className="mx-auto mt-6 max-w-6xl px-4">
        <SampleTag>Prototaip demo · data contoh</SampleTag>
      </div>
    </div>
  );
}
