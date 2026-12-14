import { useShallow } from 'zustand/react/shallow';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ExternalLink, Lock, Pencil, Plus, Send } from 'lucide-react';
import { useStore, toast } from '@/store/store';
import { programmeFill, soldByPackage } from '@/store/selectors';
import { Badge, Button, Card, CardHeader, EmptyState, KeyVal, LinkButton, Money, Notice, PageHeader, Progress, StatusChip } from '@/components/ui';
import { ProgrammeWizard } from '@/portals/shared/ProgrammeWizard';
import { PKG_LABEL, STREAM_LABEL } from '@/lib/labels';
import { fmtDate } from '@/lib/dates';
import { num } from '@/lib/money';
import { useOrg } from './useOrg';

export function ProgrammeList({ base = '/penganjur' }: { base?: string }) {
  const org = useOrg();
  const orgId = org?.id ?? 'org_angkasa';
  const programmes = useStore(useShallow((s) => s.programmes.filter((p) => p.organiserId === orgId && p.status !== 'closed')));
  const bookings = useStore((s) => s.bookings);
  return (
    <div>
      <PageHeader title="Program" sub="Program anda dan status kelulusan." actions={<LinkButton to={`${base}/program/baru`}><Plus className="h-4 w-4" /> Cipta program</LinkButton>} />
      {!programmes.length && <EmptyState title="Belum ada program" sub="Cipta program pertama anda dan hantar untuk kelulusan." action={<LinkButton to={`${base}/program/baru`}>Cipta program</LinkButton>} />}
      <div className="grid gap-4 md:grid-cols-2">
        {programmes.map((p) => {
          const f = programmeFill(p, bookings);
          return (
            <Link key={p.id} to={`${base}/program/${p.id}`} className="rounded-[18px] border border-line bg-white p-5 hover:border-brand">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-semibold leading-snug">{p.title}</p>
                  <p className="text-sm text-ink-3">{p.locationLabel}</p>
                </div>
                <StatusChip status={p.status} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2"><Badge>{STREAM_LABEL[p.stream]}</Badge>{p.paymentOptions.instalment && <Badge tone="info">Ansuran</Badge>}</div>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs text-ink-3"><span>{num(f.sold)} / {num(f.quota)} bahagian</span><span>{f.pct}%</span></div>
                <Progress value={f.pct} />
              </div>
              <p className="mt-3 text-xs text-ink-3">Dibuka {fmtDate(p.openDate)} · tutup {fmtDate(p.closeDate)} · sembelihan {fmtDate(p.slaughterDates[0])}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function ProgrammeNew({ base = '/penganjur', organiserId }: { base?: string; organiserId?: string }) {
  const org = useOrg();
  const navigate = useNavigate();
  const id = organiserId ?? org!.id;
  return (
    <div>
      <PageHeader title="Cipta program" sub="Lengkapkan butiran dan hantar untuk kelulusan platform." />
      <ProgrammeWizard organiserId={id} onDone={(p) => navigate(`${base}/program/${p.id}`)} onCancel={() => navigate(`${base}/program`)} />
    </div>
  );
}

export function ProgrammeDetail({ base = '/penganjur' }: { base?: string }) {
  const { id } = useParams();
  const p = useStore((s) => s.programmes.find((x) => x.id === id));
  const org = useStore((s) => s.organisers.find((o) => o.id === p?.organiserId));
  const bookings = useStore((s) => s.bookings);
  const animals = useStore((s) => s.animals);
  const setStatus = useStore((s) => s.setProgrammeStatus);
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  if (!p || !org) return <EmptyState title="Program tidak dijumpai" action={<LinkButton to={`${base}/program`}>Senarai program</LinkButton>} />;
  const locked = p.status === 'live' || p.status === 'approved' || p.status === 'submitted';
  const sold = soldByPackage(bookings, p.id);
  const f = programmeFill(p, bookings);
  const an = animals.filter((a) => a.programmeId === p.id);
  if (editing)
    return (
      <div>
        <PageHeader title={`Edit: ${p.title}`} />
        <ProgrammeWizard organiserId={org.id} existing={p} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
      </div>
    );
  return (
    <div>
      <PageHeader
        eyebrow={STREAM_LABEL[p.stream]}
        title={p.title}
        sub={p.locationLabel}
        actions={
          <>
            {(p.status === 'live' || p.status === 'submitted') && <Button variant="outline" onClick={() => window.open(`/p/${p.slug}`, '_blank')}><ExternalLink className="h-4 w-4" /> {p.status === 'live' ? 'Lihat halaman awam' : 'Pratonton'}</Button>}
            {!locked && <Button variant="outline" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /> Edit</Button>}
            {(p.status === 'draft' || p.status === 'rejected') && (
              <Button onClick={() => { setStatus(p.id, 'submitted'); toast({ title: 'Dihantar untuk kelulusan', body: 'Pasukan platform akan menyemak program anda.' }); }}><Send className="h-4 w-4" /> Hantar untuk kelulusan</Button>
            )}
          </>
        }
      />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <StatusChip status={p.status} />
        {locked && <Badge icon={<Lock className="h-3 w-3" />}>{p.status === 'live' ? 'Dikunci: program aktif' : 'Dikunci semasa semakan'}</Badge>}
      </div>
      {p.status === 'rejected' && <Notice tone="bad" className="mb-5" title="Program ditolak">{p.rejectReason}</Notice>}
      {p.status === 'submitted' && <Notice tone="warn" className="mb-5" title="Menunggu kelulusan">Program akan disiarkan di pasaran selepas diluluskan oleh platform{org.status !== 'approved' ? ' (penganjur juga belum diluluskan)' : ''}.</Notice>}
      {p.status === 'live' && <Notice tone="info" className="mb-5">Program aktif dikunci untuk melindungi peserta. Perubahan harga atau pakej memerlukan permohonan kepada platform.</Notice>}
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Pakej & kuota" />
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-ink-3"><tr><th className="py-2">Pakej</th><th className="py-2 text-right">Harga</th><th className="py-2 text-right">Dijual</th><th className="py-2 text-right">Kuota</th></tr></thead>
            <tbody>
              {p.packages.map((x) => (
                <tr key={x.id} className="border-t border-line">
                  <td className="py-2.5 font-medium">{PKG_LABEL[x.type]}</td>
                  <td className="py-2.5 text-right"><Money v={x.price} /></td>
                  <td className="py-2.5 text-right">{sold.get(x.id) ?? 0}</td>
                  <td className="py-2.5 text-right">{x.quota}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4"><Progress value={f.pct} /><p className="mt-1 text-xs text-ink-3">{f.pct}% kuota diisi · {an.length} haiwan</p></div>
        </Card>
        <Card>
          <CardHeader title="Butiran" />
          <KeyVal k="Dibuka" v={fmtDate(p.openDate)} />
          <KeyVal k="Ditutup" v={fmtDate(p.closeDate)} />
          <KeyVal k="Sembelihan" v={fmtDate(p.slaughterDates[0])} />
          <KeyVal k="Bayaran" v={p.paymentOptions.instalment ? `Penuh / ansuran ${p.paymentOptions.months.join(', ')} bulan` : 'Penuh'} />
          {p.paymentOptions.bpa && <KeyVal k="Potongan gaji BPA" v="Dibenarkan" />}
          {p.meatOption && <KeyVal k="Pilihan daging" v="Agih semua / ambil 1/3" />}
          <KeyVal k="Audiens" v={p.audience === 'members_only' ? 'Ahli koperasi sahaja' : 'Orang awam'} />
          <p className="mt-3 text-sm text-ink-2">{p.distributionPlan}</p>
          <Button variant="ghost" size="sm" className="mt-2" onClick={() => navigate(`${base === '/penganjur' ? '/penganjur/haiwan' : base}`)}>Lihat haiwan</Button>
        </Card>
      </div>
    </div>
  );
}
