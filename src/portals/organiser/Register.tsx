import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, Hourglass, Landmark, Lock, Sparkles, Users } from 'lucide-react';
import { useStore } from '@/store/store';
import { Button, Card, Checkbox, Field, Input, Notice, RadioCard, Select, Textarea } from '@/components/ui';
import { FileUploadMock, Stepper } from '@/components/widgets';
import { describeFee } from '@/lib/fees';
import { slugify } from '@/lib/ids';
import type { OrgDocument, OrganiserType, Stream } from '@/data/types';

const STEPS = ['Jenis penganjur', 'Butiran organisasi', 'Dokumen', 'Akaun bank', 'Perjanjian', 'Dihantar'];

const DOCS: Record<'yayasan' | 'masjid' | 'ngo', { id: string; name: string }[]> = {
  yayasan: [
    { id: 'ssm', name: 'Sijil pendaftaran SSM / ROS' },
    { id: 'lesen', name: 'Lesen kutipan derma' },
    { id: 'bank', name: 'Surat pengesahan bank' },
    { id: 'mou', name: 'Perjanjian rakan lapangan luar negara' },
  ],
  masjid: [
    { id: 'jais', name: 'Surat Majlis Agama Islam Negeri / surat lantikan JAIS' },
    { id: 'ajk', name: 'Senarai jawatankuasa qariah' },
    { id: 'bank', name: 'Surat pengesahan bank' },
  ],
  ngo: [
    { id: 'ros', name: 'Sijil pendaftaran ROS' },
    { id: 'bank', name: 'Surat pengesahan bank' },
  ],
};
const STATES = ['Selangor', 'W.P. Kuala Lumpur', 'Johor', 'Pahang', 'Perak', 'Kedah', 'Kelantan', 'Terengganu', 'Negeri Sembilan', 'Melaka', 'Pulau Pinang', 'Perlis', 'Sabah', 'Sarawak'];

export default function Register() {
  const navigate = useNavigate();
  const fees = useStore((s) => s.fees);
  const register = useStore((s) => s.registerOrganiser);
  const setPersona = useStore((s) => s.setPersona);
  const [step, setStep] = useState(0);
  const [type, setType] = useState<'yayasan' | 'masjid' | 'ngo'>('masjid');
  const [f, setF] = useState({ name: '', regNo: '', licenceNo: '', address: '', district: '', state: 'Selangor', person: '', phone: '', email: '', description: '' });
  const [docs, setDocs] = useState<Record<string, string>>({});
  const [bank, setBank] = useState({ bankName: 'Bank Islam', account: '', holder: '' });
  const [agree, setAgree] = useState({ terms: false, fee: false, pdpa: false });
  const [newId, setNewId] = useState('');

  const sample = () => {
    setType('masjid');
    setF({ name: 'Masjid As-Salam, Puchong', regNo: 'JAIS/MSJ/PTG/0342', licenceNo: '', address: 'Jalan Kenari 5, Bandar Puchong Jaya, 47100 Puchong', district: 'Petaling', state: 'Selangor', person: 'Encik Fauzi Rahman (Setiausaha)', phone: '012-551 2048', email: 'qurban@assalam-puchong.contoh.my', description: 'Jawatankuasa qariah Masjid As-Salam menganjurkan qurban untuk penduduk Bandar Puchong Jaya.' });
    setBank({ bankName: 'Bank Islam', account: '12045010098765', holder: 'Masjid As-Salam Puchong' });
  };

  const docList = DOCS[type];
  const valid = [
    true,
    f.name.length > 4 && f.regNo.length > 4 && f.person.length > 3 && /\S+@\S+\.\S+/.test(f.email) && f.phone.length >= 9 && (type !== 'yayasan' || f.licenceNo.length > 3),
    docList.every((d) => docs[d.id]),
    bank.account.length >= 8 && bank.holder.length > 3,
    agree.terms && agree.fee && agree.pdpa,
  ];

  const submit = () => {
    const streams: Stream[] = type === 'masjid' ? ['komuniti'] : type === 'yayasan' ? ['luar_negara'] : ['luar_negara', 'komuniti'];
    const documents: OrgDocument[] = docList.map((d) => ({ id: d.id, name: d.name, fileName: docs[d.id], status: 'menunggu' }));
    const id = register({
      name: f.name,
      shortName: f.name.split(',')[0],
      type: type as OrganiserType,
      streams,
      regNo: f.regNo,
      licenceNo: f.licenceNo || undefined,
      address: f.address,
      state: f.state,
      district: f.district,
      description: f.description || `${f.name} — penganjur qurban.`,
      bank: { bankName: bank.bankName, accountMasked: `•••• •••• ${bank.account.slice(-4)}`, holder: bank.holder },
      documents,
      contact: { person: f.person, phone: f.phone, email: f.email },
      slug: slugify(f.name),
    });
    setNewId(id);
    setStep(5);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-gold">Untuk yayasan, NGO dan qariah masjid</p>
          <h1 className="text-3xl font-semibold">Daftar sebagai penganjur</h1>
        </div>
        {step < 5 && <Button variant="soft" size="sm" onClick={sample}><Sparkles className="h-4 w-4" /> Isi data contoh</Button>}
      </div>
      <div className="mt-5"><Stepper steps={STEPS} current={step} onStepClick={step < 5 ? setStep : undefined} /></div>
      <Card className="mt-6 p-6">
        {step === 0 && (
          <div className="space-y-3">
            <RadioCard name="t" checked={type === 'yayasan'} onSelect={() => setType('yayasan')} title={<span className="flex items-center gap-2"><Landmark className="h-5 w-5 text-brand" /> Yayasan</span>} sub="Qurban luar negara bersama rakan lapangan. Memerlukan lesen kutipan." />
            <RadioCard name="t" checked={type === 'ngo'} onSelect={() => setType('ngo')} title={<span className="flex items-center gap-2"><Users className="h-5 w-5 text-brand" /> NGO</span>} sub="Pertubuhan berdaftar ROS. Luar negara dan/atau komuniti." />
            <RadioCard name="t" checked={type === 'masjid'} onSelect={() => setType('masjid')} title={<span className="flex items-center gap-2"><Building2 className="h-5 w-5 text-brand" /> Qariah masjid</span>} sub="Qurban komuniti dengan sembelihan di masjid." />
            <div className="flex items-start gap-3 rounded-2xl border border-dashed border-line p-4 text-sm text-ink-3">
              <Lock className="mt-0.5 h-5 w-5 shrink-0" />
              <p><strong className="text-ink">Koperasi di bawah ANGKASA</strong> tidak boleh mendaftar sendiri. Koperasi ditambah oleh Biro Angkasa.</p>
            </div>
          </div>
        )}
        {step === 1 && (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Nama organisasi" htmlFor="on" required className="md:col-span-2"><Input id="on" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label={type === 'masjid' ? 'No. pendaftaran / rujukan JAIS' : type === 'yayasan' ? 'No. SSM' : 'No. ROS'} htmlFor="or" required><Input id="or" value={f.regNo} onChange={(e) => setF({ ...f, regNo: e.target.value })} /></Field>
            {type === 'yayasan' ? <Field label="No. lesen kutipan" htmlFor="ol" required><Input id="ol" value={f.licenceNo} onChange={(e) => setF({ ...f, licenceNo: e.target.value })} /></Field> : <div />}
            <Field label="Alamat" htmlFor="oa" className="md:col-span-2"><Input id="oa" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
            <Field label="Daerah" htmlFor="od"><Input id="od" value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} /></Field>
            <Field label="Negeri" htmlFor="os"><Select id="os" value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })}>{STATES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
            <Field label="Pegawai dihubungi" htmlFor="op" required><Input id="op" value={f.person} onChange={(e) => setF({ ...f, person: e.target.value })} /></Field>
            <Field label="Telefon" htmlFor="ot" required><Input id="ot" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            <Field label="E-mel rasmi" htmlFor="oe" required className="md:col-span-2"><Input id="oe" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Penerangan ringkas" htmlFor="odsc" className="md:col-span-2"><Textarea id="odsc" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-3">
            <p className="text-sm text-ink-3">Dokumen diperlukan untuk {type === 'masjid' ? 'qariah masjid' : type === 'yayasan' ? 'yayasan' : 'NGO'}:</p>
            {docList.map((d) => <FileUploadMock key={d.id} label={d.name} fileName={docs[d.id]} onUpload={(n) => setDocs({ ...docs, [d.id]: n })} />)}
            <Button variant="ghost" size="sm" onClick={() => setDocs(Object.fromEntries(docList.map((d) => [d.id, `${d.id}-${slugify(f.name || 'dokumen')}.pdf`])))}>Muat naik semua (demo)</Button>
          </div>
        )}
        {step === 3 && (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Bank" htmlFor="bb"><Select id="bb" value={bank.bankName} onChange={(e) => setBank({ ...bank, bankName: e.target.value })}>{['Bank Islam', 'Maybank Islamic', 'CIMB Islamic', 'Bank Muamalat', 'Bank Rakyat', 'RHB Islamic'].map((b) => <option key={b}>{b}</option>)}</Select></Field>
            <Field label="No. akaun" htmlFor="ba" required><Input id="ba" inputMode="numeric" value={bank.account} onChange={(e) => setBank({ ...bank, account: e.target.value.replace(/\D/g, '') })} /></Field>
            <Field label="Nama pemegang akaun" htmlFor="bh" required className="md:col-span-2" hint="Mesti atas nama organisasi, bukan individu."><Input id="bh" value={bank.holder} onChange={(e) => setBank({ ...bank, holder: e.target.value })} /></Field>
            <Notice tone="info" className="md:col-span-2">Semua kutipan diselesaikan ke akaun ini selepas yuran platform. Penukaran akaun kemudian memerlukan kelulusan semula.</Notice>
          </div>
        )}
        {step === 4 && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-cream p-4 text-sm">
              <p className="font-semibold">Ringkasan yuran (contoh)</p>
              <ul className="mt-2 space-y-1 text-ink-2">
                <li>Yuran platform: luar negara {describeFee(fees.platform.luar_negara)}, komuniti {describeFee(fees.platform.komuniti)} daripada setiap bayaran</li>
                <li>Caj gerbang: RM {fees.gateway.fpxFixed.toFixed(2)} setiap FPX, {fees.gateway.cardPct}% kad</li>
                <li>Komisen ejen: {describeFee(fees.agent)} bagi tempahan melalui ejen (dibayar oleh {fees.agent.payer === 'organiser' ? 'penganjur' : 'platform'})</li>
                <li>Penyelesaian bulanan ke akaun bank berdaftar</li>
              </ul>
            </div>
            <Checkbox checked={agree.terms} onChange={(v) => setAgree({ ...agree, terms: v })}>Saya bersetuju dengan Terma Penganjur platform, termasuk kewajipan melaksanakan qurban mengikut akad wakalah dan memuat naik bukti.</Checkbox>
            <Checkbox checked={agree.fee} onChange={(v) => setAgree({ ...agree, fee: v })}>Saya bersetuju dengan struktur yuran di atas.</Checkbox>
            <Checkbox checked={agree.pdpa} onChange={(v) => setAgree({ ...agree, pdpa: v })}>Saya akan melindungi data peserta mengikut PDPA dan hanya menggunakannya untuk pelaksanaan qurban.</Checkbox>
          </div>
        )}
        {step === 5 && (
          <div className="py-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-warn-bg"><Hourglass className="h-8 w-8 text-warn" /></div>
            <h2 className="mt-4 text-2xl font-semibold">Menunggu kelulusan platform</h2>
            <p className="mx-auto mt-2 max-w-md text-ink-3">Terima kasih, {f.name}. Pasukan kami akan menyemak dokumen dalam 3 hari bekerja. Sementara itu, anda boleh menyediakan program pertama.</p>
            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              <Button onClick={() => { setPersona({ key: 'organiser', organiserId: newId }); navigate('/penganjur/program/baru'); }}>Sediakan program pertama</Button>
              <Button variant="outline" onClick={() => { setPersona({ key: 'organiser', organiserId: newId }); navigate('/penganjur'); }}>Ke portal penganjur</Button>
            </div>
          </div>
        )}
        {step < 5 && (
          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-between">
            <Button variant="ghost" onClick={() => (step === 0 ? navigate('/') : setStep(step - 1))}><ArrowLeft className="h-4 w-4" /> {step === 0 ? 'Batal' : 'Kembali'}</Button>
            {step < 4 ? (
              <Button onClick={() => setStep(step + 1)} disabled={!valid[step]}>Teruskan <ArrowRight className="h-4 w-4" /></Button>
            ) : (
              <Button onClick={submit} disabled={!valid[4]}>Hantar permohonan</Button>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
