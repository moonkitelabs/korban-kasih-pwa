import { Link, useNavigate } from 'react-router-dom';
import { CreditCard, FlaskConical, KeyRound, Mail, Play, RotateCcw, WifiOff } from 'lucide-react';
import { useStore } from '@/store/store';
import type { Persona } from '@/data/types';
import { Button, Card, Notice, SampleTag } from '@/components/ui';
import { DEMO_OTP } from '@/brand';
import { describeFee } from '@/lib/fees';

interface Script {
  no: number;
  title: string;
  persona: Persona;
  personaLabel: string;
  start: string;
  steps: string[];
}

const SCRIPTS: Script[] = [
  {
    no: 1,
    title: 'Qurban luar negara melalui pautan ejen (orang awam)',
    persona: { key: 'guest' },
    personaLabel: 'Orang awam',
    start: '/p/kemboja-2027?ref=AMIN',
    steps: [
      'Buka /p/kemboja-2027?ref=AMIN — perhatikan cip "Anda dirujuk oleh ejen AMIN".',
      'Tempah 2 bahagian lembu, satu nama dengan "(arwah)".',
      'Bayar → Berjaya → halaman berjaya. Perhatikan tag lembu yang diberikan.',
      'Buka pautan semakan.',
      'Tukar ke Pelaksana: buka haiwan dengan tag tadi, tekan Slaughtered, rakam video & ambil foto. Tukar Offline, hantar laporan agihan, kemudian Online semula.',
      'Buka semula pautan semakan: video, laporan dan sijil tersedia.',
      'Tukar ke Ejen AMIN: komisen baharu dipaparkan.',
      'Tukar ke Pentadbir: transaksi dipaparkan dengan yuran platform.',
    ],
  },
  {
    no: 2,
    title: 'Ahli ANGKASA dengan ansuran',
    persona: { key: 'guest' },
    personaLabel: 'Orang awam (ahli belum disahkan)',
    start: '/k/koperasi-guru-selangor',
    steps: [
      'Buka /k/koperasi-guru-selangor.',
      `Sahkan ahli: No. KP 850312-10-5524 (atau KGS-00123), OTP ${DEMO_OTP}.`,
      'Tempah 1 bahagian, pilih Ansuran 6 bulan dan lihat jadual (10 bulan dikelabukan kerana melepasi tarikh sembelihan).',
      'Bayar ansuran pertama.',
      'Tukar ke Biro Angkasa: ahli dipaparkan di bawah koperasinya; senarai tunggakan wujud di Ansuran.',
      'Tukar ke Koperasi: tempahan dipaparkan.',
    ],
  },
  {
    no: 3,
    title: 'Masjid komuniti',
    persona: { key: 'guest' },
    personaLabel: 'Orang awam',
    start: '/program?aliran=komuniti',
    steps: ['Pilih "Komuniti", tekan "Berhampiran saya", buka Masjid Al-Falah.', 'Tempah 1 kambing dan pilih "Ambil 1/3".', 'Pautan semakan menunjukkan tempat, masa dan slot pengambilan daging.'],
  },
  {
    no: 4,
    title: 'Pendaftaran penganjur baharu',
    persona: { key: 'guest' },
    personaLabel: 'Orang awam',
    start: '/penganjur/daftar',
    steps: [
      'Daftar sebagai masjid baharu (guna "Isi data contoh"), muat naik dokumen → Menunggu kelulusan.',
      'Tukar ke Pentadbir → Kelulusan: semak dan luluskan penganjur, kemudian luluskan program yang dihantar (Masjid Nurul Iman sudah ada program menunggu; atau cipta program untuk masjid baharu dari portal penganjurnya).',
      'Kembali ke laman awam: program kini disenaraikan.',
    ],
  },
  {
    no: 5,
    title: 'Operasi penganjur',
    persona: { key: 'organiser', organiserId: 'org_yig' },
    personaLabel: 'Penganjur: Yayasan Ihsan Global',
    start: '/penganjur',
    steps: ['Papan pemuka.', 'Pautan & promosi: cipta pautan kongsi dan salin.', 'Ejen: luluskan permohonan HANA.', 'Haiwan: kemas kini status haiwan secara manual.', 'Senarai lafaz: cetak senarai nama.', 'Kewangan: lejar dan penyata penyelesaian.'],
  },
  {
    no: 6,
    title: 'Ejen menempah untuk pelanggan',
    persona: { key: 'agent' },
    personaLabel: 'Ejen: AMIN',
    start: '/ejen/tempah',
    steps: ['Tempah untuk pelanggan → jana pautan bayaran 48 jam → "Hantar melalui WhatsApp".', 'Buka pautan sebagai pelanggan dan bayar.', 'Tunjuk juga versi pautan tamat tempoh (butang di bawah).'],
  },
  {
    no: 7,
    title: 'Hasil platform',
    persona: { key: 'admin' },
    personaLabel: 'Pentadbir platform',
    start: '/admin/hasil',
    steps: ['Papan pemuka hasil mengikut aliran.', 'Tetapan yuran: tukar yuran ANGKASA dari 2% ke 2.5% dan lihat angka dikemas kini.', 'Transaksi: eksport CSV.'],
  },
  {
    no: 8,
    title: 'Anti-penipuan',
    persona: { key: 'guest' },
    personaLabel: 'Orang awam',
    start: '/semak-ejen',
    steps: ['Semak AMIN (aktif), kemudian FAIZ (digantung).', '"Laporkan" mencipta aduan yang dipaparkan di Pentadbir → Aduan.'],
  },
];

export default function DemoGuide() {
  const navigate = useNavigate();
  const setPersona = useStore((s) => s.setPersona);
  const resetDemo = useStore((s) => s.resetDemo);
  const fees = useStore((s) => s.fees);
  const brand = useStore((s) => s.platform.brandName);
  const expired = useStore((s) => s.bookings.find((b) => b.token === 'x9tmp2'));
  const start = (s: Script) => {
    setPersona(s.persona);
    if (s.no === 2) useStore.getState().setVerifiedMember(undefined);
    navigate(s.start);
  };
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex items-start gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#111A14] text-gold"><FlaskConical className="h-7 w-7" /></div>
        <div>
          <h1 className="text-3xl font-semibold">Panduan demo</h1>
          <p className="mt-1 text-ink-3">Prototaip boleh klik {brand}. Tiada backend: semua data disimpan dalam pelayar dan dikongsi antara portal.</p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-4">
        <Card className="flex gap-3"><KeyRound className="h-5 w-5 shrink-0 text-brand" /><p className="text-sm">Setiap kod OTP ialah <strong className="font-mono">{DEMO_OTP}</strong>.</p></Card>
        <Card className="flex gap-3"><CreditCard className="h-5 w-5 shrink-0 text-brand" /><p className="text-sm">Halaman bayaran demo mempunyai butang <strong>Berjaya / Gagal / Tertunda</strong>.</p></Card>
        <Card className="flex gap-3"><WifiOff className="h-5 w-5 shrink-0 text-brand" /><p className="text-sm">Aplikasi pelaksana ada suis <strong>Online / Offline</strong>.</p></Card>
        <Card className="flex gap-3"><RotateCcw className="h-5 w-5 shrink-0 text-brand" /><div className="text-sm"><p>Pulihkan data asal bila-bila masa.</p><button onClick={resetDemo} className="mt-1 font-semibold text-brand underline">Reset data demo</button></div></Card>
      </div>

      <h2 className="mt-10 text-2xl font-semibold">Skrip demo</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {SCRIPTS.map((s) => (
          <Card key={s.no} className="flex flex-col">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand font-bold text-white">{s.no}</span>
              <div>
                <h3 className="text-lg font-semibold leading-snug">{s.title}</h3>
                <p className="text-xs font-semibold text-ink-3">Persona permulaan: {s.personaLabel}</p>
              </div>
            </div>
            <ol className="mt-3 flex-1 list-decimal space-y-1 pl-5 text-sm text-ink-2">
              {s.steps.map((x, i) => <li key={i}>{x}</li>)}
            </ol>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={() => start(s)}><Play className="h-4 w-4" /> Mulakan</Button>
              {s.no === 6 && expired && (
                <Button variant="outline" onClick={() => { setPersona({ key: 'guest' }); navigate(`/bayar/${expired.ref}`); }}>Pautan tamat tempoh</Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      <h2 className="mt-10 text-2xl font-semibold">Pratonton e-mel</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {[['resit', 'Resit'], ['status', 'Kemas kini status'], ['otp', 'OTP'], ['peringatan', 'Peringatan ansuran'], ['tertunggak', 'Ansuran tertunggak']].map(([k, l]) => (
          <Link key={k} to={`/demo/emel/${k}`} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:bg-soft"><Mail className="h-4 w-4 text-brand" /> {l}</Link>
        ))}
      </div>

      <h2 className="mt-10 flex items-center gap-3 text-2xl font-semibold">Andaian & data contoh <SampleTag /></h2>
      <Notice tone="warn" className="mt-3" title="Nilai perniagaan yang belum dimuktamadkan">
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>Nama jenama ({brand}) dan domain — boleh ditukar dalam satu baris di <code>src/brand.ts</code>.</li>
          <li>Harga contoh: luar negara 1/7 lembu RM 350–450, kambing RM 650–850; komuniti 1/7 lembu RM 720–820, kambing RM 1,150–1,350; ANGKASA 1/7 lembu RM 750.</li>
          <li>Negara contoh: Kemboja, Bangladesh, Tanzania. Kadar pertukaran mata wang tempatan adalah contoh.</li>
          <li>Yuran platform: luar negara {describeFee(fees.platform.luar_negara)}, komuniti {describeFee(fees.platform.komuniti)}, ANGKASA {describeFee(fees.platform.angkasa)}. Komisen ejen {describeFee(fees.agent)} dibayar oleh {fees.agent.payer === 'organiser' ? 'penganjur' : 'platform'}. Caj gerbang RM {fees.gateway.fpxFixed.toFixed(2)} / FPX, {fees.gateway.cardPct}% kad.</li>
          <li>Tarikh sembelihan 10 Zulhijjah 1448H diandaikan 27 Mei 2027. Ansuran mesti selesai 7 hari sebelum sembelihan.</li>
          <li>Polisi ansuran tidak dijelaskan dan potongan gaji BPA tertakluk kepada persetujuan Biro Angkasa.</li>
          <li>Status haiwan yang telah "disembelih" dalam data contoh adalah simulasi untuk menunjukkan paparan.</li>
          <li>Semua nama orang, No. KP, nombor pendaftaran dan akaun bank adalah rekaan.</li>
        </ul>
      </Notice>
    </div>
  );
}
