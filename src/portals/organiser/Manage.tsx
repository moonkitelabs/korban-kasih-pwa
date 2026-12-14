import { useShallow } from 'zustand/react/shallow';
import { useState } from 'react';
import { Check, Download, FileImage, FileText, Film, Lock, Plus, ShieldAlert, UserPlus, X } from 'lucide-react';
import { useStore, toast } from '@/store/store';
import { agentStats, linkStats, useTxRows } from '@/store/selectors';
import { DataTable, type Column } from '@/components/DataTable';
import { Badge, Button, Card, CardHeader, EmptyState, Field, ImagePlaceholder, Input, KeyVal, Money, Notice, PageHeader, Select, StatusChip, Textarea } from '@/components/ui';
import { FileUploadMock, ShareLinkCard } from '@/components/widgets';
import { Modal } from '@/components/overlays';
import { copyText } from '@/lib/share';
import { describeFee } from '@/lib/fees';
import { fmtDate } from '@/lib/dates';
import { ORG_TYPE_LABEL } from '@/lib/labels';
import type { Agent } from '@/data/types';
import { useOrg } from './useOrg';

/* ---------------- Links & promo ---------------- */
export function LinksPage() {
  const org = useOrg()!;
  const links = useStore(useShallow((s) => s.shareLinks.filter((l) => l.organiserId === org.id && (l.ownerType === 'organiser' || l.ownerType === 'programme'))));
  const programmes = useStore(useShallow((s) => s.programmes.filter((p) => p.organiserId === org.id && p.status === 'live')));
  const bookings = useStore((s) => s.bookings);
  const createLink = useStore((s) => s.createShareLink);
  const rows = useTxRows();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [target, setTarget] = useState('org');
  const create = () => {
    const p = programmes.find((x) => x.id === target);
    const l = createLink({ ownerType: p ? 'programme' : 'organiser', ownerId: p?.id ?? org.id, organiserId: org.id, programmeId: p?.id, label: label || (p ? p.title : `Halaman ${org.shortName}`), basePath: p ? `/p/${p.slug}` : `/o/${org.slug}` });
    setOpen(false);
    setLabel('');
    copyText(`${window.location.origin}${l.path}`, 'Pautan baharu dicipta & disalin');
  };
  const waText = (t: string) => `Assalamualaikum. Sertai ${t} bersama ${org.name}. Bayar melalui halaman rasmi:`;
  return (
    <div>
      <PageHeader title="Pautan & promosi" sub="Kongsi pautan anda sendiri. Setiap klik, tempahan dan jualan direkodkan." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Cipta pautan kongsi</Button>} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {links.map((l) => (
          <ShareLinkCard key={l.id} title={l.label} sub={`Dicipta ${fmtDate(l.createdAt)}`} path={l.path} waText={waText(l.label)} stats={{ clicks: l.clicks, ...linkStats(l, bookings, rows) }} />
        ))}
      </div>
      <h2 className="mt-10 text-xl font-semibold">Kit promosi</h2>
      <p className="mb-4 text-sm text-ink-3">Bahan sedia guna dengan jenama anda. Fail sebenar dijana dalam versi produksi.</p>
      <div className="grid gap-4 md:grid-cols-3">
        {[
          { icon: <FileImage className="h-5 w-5" />, t: 'Poster A4 & WhatsApp', d: 'Dengan kod QR pautan anda', label: 'Poster' },
          { icon: <Film className="h-5 w-5" />, t: 'Video pendek 30 saat', d: 'Format menegak untuk status', label: 'Video promosi' },
          { icon: <FileText className="h-5 w-5" />, t: 'Teks sedia guna', d: 'Mesej WhatsApp & Facebook', label: 'Teks' },
        ].map((x) => (
          <Card key={x.t}>
            <ImagePlaceholder label={x.label} className="aspect-video" tone="cream" icon={x.icon} />
            <p className="mt-3 font-semibold">{x.t}</p>
            <p className="text-sm text-ink-3">{x.d}</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => (x.label === 'Teks' ? copyText(`${waText(programmes[0]?.title ?? 'program qurban')} ${window.location.origin}${links[0]?.path ?? ''}`, 'Teks promosi disalin') : toast({ title: `${x.t} dimuat turun (demo)` }))}>
              <Download className="h-4 w-4" /> {x.label === 'Teks' ? 'Salin teks' : 'Muat turun'}
            </Button>
          </Card>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Cipta pautan kongsi" footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Batal</Button><Button onClick={create}>Cipta & salin</Button></>}>
        <div className="space-y-4">
          <Field label="Pautan ke" htmlFor="lt">
            <Select id="lt" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="org">Halaman penganjur</option>
              {programmes.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </Select>
          </Field>
          <Field label="Label kempen" htmlFor="ll" hint="cth. Kumpulan WhatsApp qariah, Ceramah Jumaat"><Input id="ll" value={label} onChange={(e) => setLabel(e.target.value)} /></Field>
        </div>
      </Modal>
    </div>
  );
}

/* ---------------- Agents ---------------- */
export function Agents() {
  const org = useOrg()!;
  const agents = useStore((s) => s.agents);
  const fees = useStore((s) => s.fees);
  const bookings = useStore((s) => s.bookings);
  const setLink = useStore((s) => s.setAgentLink);
  const rows = useTxRows((r) => r.organiser.id === org.id);
  const [rate, setRate] = useState(fees.agent.value);
  const [confirm, setConfirm] = useState<Agent | null>(null);
  const pending = agents.filter((a) => a.organiserLinks.some((l) => l.organiserId === org.id && l.status === 'pending'));
  const mine = agents.filter((a) => a.platformLevel ? a.organiserLinks.some((l) => l.organiserId === org.id && l.status === 'approved') : a.organiserLinks.some((l) => l.organiserId === org.id && l.status !== 'pending'));
  const linkStatus = (a: Agent) => a.organiserLinks.find((l) => l.organiserId === org.id)?.status;
  const cols: Column<Agent>[] = [
    { key: 'c', header: 'Ejen', render: (a) => <div><p className="font-semibold"><span className="font-mono text-brand">{a.code}</span> · {a.name}</p><p className="text-xs text-ink-3">{a.phone}{a.platformLevel ? ' · ejen platform' : ''}</p></div>, sort: (a) => a.code },
    { key: 's', header: 'Jualan', align: 'right', render: (a) => <Money v={agentStats(a, rows, bookings).sales} />, sort: (a) => agentStats(a, rows, bookings).sales },
    { key: 'd', header: 'Komisen tertunggak', align: 'right', render: (a) => <Money v={agentStats(a, rows, bookings).due} strong /> },
    { key: 'p', header: 'Komisen dibayar', align: 'right', render: (a) => <Money v={agentStats(a, rows, bookings).paid} className="text-ink-3" /> },
    { key: 'st', header: 'Status', render: (a) => (a.status !== 'active' ? <StatusChip status={a.status} /> : linkStatus(a) === 'rejected' ? <Badge tone="bad">Dinyahaktif</Badge> : <StatusChip status="active" />) },
    {
      key: 'x',
      header: '',
      align: 'right',
      render: (a) =>
        a.status === 'active' && linkStatus(a) === 'approved' ? (
          <Button size="sm" variant="ghost" className="text-bad" onClick={() => setConfirm(a)}>Nyahaktif serta-merta</Button>
        ) : linkStatus(a) === 'rejected' ? (
          <Button size="sm" variant="outline" onClick={() => setLink(a.code, org.id, 'approved')}>Aktifkan semula</Button>
        ) : null,
    },
  ];
  return (
    <div>
      <PageHeader title="Ejen" sub="Ejen hanya berkongsi pautan rasmi. Komisen dikira atas transaksi berbayar sahaja." />
      <Card className="mb-5">
        <CardHeader title="Permohonan ejen" sub="Ejen yang memohon untuk mewakili anda" />
        {!pending.length && <p className="text-sm text-ink-3">Tiada permohonan baharu.</p>}
        <div className="space-y-3">
          {pending.map((a) => (
            <div key={a.code} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream p-4">
              <div>
                <p className="font-semibold"><span className="font-mono text-brand">{a.code}</span> · {a.name}</p>
                <p className="text-sm text-ink-3">{a.phone} · {a.bank.bankName} {a.bank.accountMasked} · berdaftar sejak {fmtDate(a.createdAt)}</p>
                <p className="text-xs font-semibold text-ok">Telah mengaku tidak akan menerima tunai atau pindahan wang</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => { setLink(a.code, org.id, 'rejected'); toast({ title: `Permohonan ${a.code} ditolak`, tone: 'bad' }); }}><X className="h-4 w-4" /> Tolak</Button>
                <Button onClick={() => { setLink(a.code, org.id, 'approved'); toast({ title: `Ejen ${a.code} diluluskan`, body: 'Pautan ejen untuk program anda telah dijana.' }); }}><Check className="h-4 w-4" /> Luluskan</Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
      <div className="mb-5 grid gap-4 md:grid-cols-[1fr_340px]">
        <DataTable rows={mine} columns={cols} rowKey={(a) => a.code} search={(a) => `${a.code} ${a.name}`} />
        <Card>
          <CardHeader title="Peraturan komisen" />
          {fees.agent.payer === 'platform' ? (
            <>
              <p className="flex items-center gap-2 text-2xl font-bold">{describeFee(fees.agent)} <Lock className="h-4 w-4 text-ink-3" /></p>
              <p className="mt-1 text-sm text-ink-3">Ditetapkan dan dibayar oleh platform (baca sahaja).</p>
            </>
          ) : (
            <>
              <Field label="Kadar komisen (%)" htmlFor="cr" hint="Dibayar oleh penganjur daripada kutipan. Perubahan tertakluk kepada semakan platform.">
                <Input id="cr" type="number" step="0.5" value={rate} onChange={(e) => setRate(Number(e.target.value))} />
              </Field>
              <Button size="sm" className="mt-3" onClick={() => toast({ title: 'Permintaan kadar komisen dihantar', body: `${rate}% · menunggu pengesahan platform` })}>Simpan</Button>
            </>
          )}
          <Notice tone="bad" className="mt-4" icon={<ShieldAlert className="h-5 w-5" />}>Ejen yang dinyahaktif tidak lagi dikreditkan; pautannya memaparkan "Ejen ini tidak lagi aktif".</Notice>
        </Card>
      </div>
      <Modal open={!!confirm} onClose={() => setConfirm(null)} title={`Nyahaktif ${confirm?.code}?`} size="sm" footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>Batal</Button><Button variant="danger" onClick={() => { setLink(confirm!.code, org.id, 'rejected'); toast({ title: `Ejen ${confirm!.code} dinyahaktif`, tone: 'bad' }); setConfirm(null); }}>Nyahaktif sekarang</Button></>}>
        <p className="text-sm text-ink-2">Pautan ejen ini untuk program anda akan berhenti berfungsi serta-merta. Komisen untuk transaksi yang telah dibayar kekal.</p>
      </Modal>
    </div>
  );
}

/* ---------------- Implementers ---------------- */
export function Implementers() {
  const org = useOrg()!;
  const implementers = useStore(useShallow((s) => s.implementers.filter((i) => i.organiserIds.includes(org.id))));
  const animals = useStore((s) => s.animals);
  const invite = useStore((s) => s.inviteImplementer);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: '', organisation: '', country: org.type === 'masjid' ? 'Malaysia' : 'Kemboja', email: '', phone: '' });
  return (
    <div>
      <PageHeader title="Pelaksana" sub="Rakan lapangan luar negara atau AJK korban masjid yang mengemas kini status haiwan." actions={<Button onClick={() => setOpen(true)}><UserPlus className="h-4 w-4" /> Jemput pelaksana</Button>} />
      {!implementers.length && <EmptyState title="Belum ada pelaksana" />}
      <div className="grid gap-4 md:grid-cols-2">
        {implementers.map((i) => {
          const an = animals.filter((a) => a.implementerId === i.id);
          return (
            <Card key={i.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-semibold">{i.organisation}</p>
                  <p className="text-sm text-ink-3">{i.name} · {i.country}</p>
                </div>
                <StatusChip status={i.status} />
              </div>
              <KeyVal k="E-mel" v={i.email} />
              <KeyVal k="Telefon" v={i.phone} />
              <KeyVal k="Haiwan ditugaskan" v={`${an.length} (${an.filter((a) => a.status === 'disembelih' || a.status === 'diagihkan').length} selesai)`} />
              {i.status === 'dijemput' && <Button size="sm" variant="outline" className="mt-2" onClick={() => toast({ title: 'Jemputan dihantar semula', body: i.email })}>Hantar semula jemputan</Button>}
            </Card>
          );
        })}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Jemput pelaksana" footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Batal</Button><Button disabled={!f.organisation || !f.email} onClick={() => { invite({ ...f, organiserIds: [org.id] }); setOpen(false); toast({ title: 'Jemputan dihantar', body: `Pautan aplikasi pelaksana dihantar ke ${f.email}` }); }}>Hantar jemputan</Button></>}>
        <div className="grid gap-3">
          <Field label="Organisasi / AJK" htmlFor="io"><Input id="io" value={f.organisation} onChange={(e) => setF({ ...f, organisation: e.target.value })} /></Field>
          <Field label="Nama wakil" htmlFor="in"><Input id="in" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Negara" htmlFor="ic"><Input id="ic" value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} /></Field>
          <Field label="E-mel" htmlFor="ie"><Input id="ie" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Telefon" htmlFor="ip"><Input id="ip" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}

/* ---------------- Settings ---------------- */
export function SettingsPage() {
  const org = useOrg()!;
  const update = useStore((s) => s.updateOrganiser);
  const [desc, setDesc] = useState(org.description);
  const [bankOpen, setBankOpen] = useState(false);
  const [bank, setBank] = useState({ bankName: org.bank.bankName, account: '' });
  return (
    <div>
      <PageHeader title="Tetapan" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Profil" />
          <KeyVal k="Nama" v={org.name} />
          <KeyVal k="Jenis" v={ORG_TYPE_LABEL[org.type]} />
          <KeyVal k="No. pendaftaran" v={org.regNo} />
          {org.licenceNo && <KeyVal k="Lesen kutipan" v={org.licenceNo} />}
          <KeyVal k="Alamat" v={`${org.address}, ${org.state}`} />
          <Field label="Penerangan awam" htmlFor="od" className="mt-3"><Textarea id="od" value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
          <Button size="sm" className="mt-3" onClick={() => { update(org.id, { description: desc }); toast({ title: 'Profil dikemas kini' }); }}>Simpan</Button>
        </Card>
        <Card>
          <CardHeader title="Akaun penyelesaian" />
          <p className="text-lg font-semibold">{org.bank.bankName} {org.bank.accountMasked}</p>
          <p className="text-sm text-ink-3">{org.bank.holder}</p>
          {org.bank.pendingChange ? <Notice tone="warn" className="mt-3">Permintaan tukar akaun sedang menunggu kelulusan semula platform.</Notice> : <Notice tone="info" className="mt-3">Menukar akaun bank memerlukan kelulusan semula oleh platform untuk keselamatan.</Notice>}
          <Button size="sm" variant="outline" className="mt-3" onClick={() => setBankOpen(true)} disabled={org.bank.pendingChange}>Minta tukar akaun</Button>
        </Card>
        <Card>
          <CardHeader title="Dokumen" />
          <div className="space-y-2">
            {org.documents.map((d) => <FileUploadMock key={d.id} label={d.name} fileName={d.fileName} onUpload={(n) => update(org.id, { documents: org.documents.map((x) => (x.id === d.id ? { ...x, fileName: n, status: 'menunggu' } : x)) })} status={<StatusChip status={d.status} />} />)}
          </div>
        </Card>
        <Card>
          <CardHeader title="Pengguna" action={<Button size="sm" variant="outline" onClick={() => toast({ title: 'Jemputan pengguna dihantar (demo)' })}><UserPlus className="h-4 w-4" /> Tambah</Button>} />
          <ul className="space-y-2">
            {org.users.map((u) => (
              <li key={u.email} className="flex items-center justify-between rounded-xl bg-cream px-3 py-2 text-sm">
                <div><p className="font-semibold">{u.name}</p><p className="text-ink-3">{u.email}</p></div>
                <Badge>{u.role}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Modal open={bankOpen} onClose={() => setBankOpen(false)} title="Tukar akaun penyelesaian" footer={<><Button variant="ghost" onClick={() => setBankOpen(false)}>Batal</Button><Button disabled={bank.account.length < 8} onClick={() => { update(org.id, { bank: { ...org.bank, pendingChange: true } }); setBankOpen(false); toast({ title: 'Permintaan dihantar', body: 'Akaun baharu akan digunakan selepas kelulusan platform.' }); }}>Hantar untuk kelulusan</Button></>}>
        <div className="space-y-3">
          <Field label="Bank" htmlFor="bb"><Input id="bb" value={bank.bankName} onChange={(e) => setBank({ ...bank, bankName: e.target.value })} /></Field>
          <Field label="No. akaun baharu" htmlFor="ba"><Input id="ba" value={bank.account} onChange={(e) => setBank({ ...bank, account: e.target.value })} /></Field>
          <FileUploadMock label="Surat pengesahan bank baharu" onUpload={() => undefined} />
        </div>
      </Modal>
    </div>
  );
}
