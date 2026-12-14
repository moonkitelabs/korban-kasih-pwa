import { useShallow } from 'zustand/react/shallow';
import { useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Download, Gauge, Link2, Users } from 'lucide-react';
import { useStore, toast } from '@/store/store';
import { PersonaGate, PortalLayout, type NavItem } from '@/app/layouts';
import { Card, CardHeader, Money, Notice, PageHeader, Stat, StatusChip, Button, Progress } from '@/components/ui';
import { DataTable, FilterSelect, type Column } from '@/components/DataTable';
import { ShareLinkCard } from '@/components/widgets';
import { BookingDrawer } from '@/portals/shared/finance';
import { effectiveStatus, isConfirmed, nextDue, paidAmount } from '@/lib/booking';
import { fmtDate } from '@/lib/dates';
import { num, rm } from '@/lib/money';
import { downloadFile, toCsv } from '@/lib/share';
import { STATUS } from '@/lib/labels';
import type { Booking } from '@/data/types';
import { DEMO_KOPERASI_ID } from '@/demo/personas';

export default function KoperasiPortal() {
  const k = useStore((s) => s.koperasi.find((x) => x.id === DEMO_KOPERASI_ID))!;
  const nav: NavItem[] = [
    { to: '/koperasi', label: 'Ringkasan', icon: <Gauge />, end: true },
    { to: '/koperasi/tempahan', label: 'Tempahan ahli', icon: <Users /> },
    { to: '/koperasi/pautan', label: 'Pautan & QR', icon: <Link2 /> },
  ];
  return (
    <PersonaGate want={['koperasi']}>
      <Routes>
        <Route element={<PortalLayout nav={nav} title={k.name} subtitle={`${k.angkasaRegNo} · di bawah ANGKASA`} status={k.status} accent="Portal koperasi" />}>
          <Route index element={<Overview />} />
          <Route path="tempahan" element={<MemberBookings />} />
          <Route path="pautan" element={<LinkPage />} />
          <Route path="*" element={<Overview />} />
        </Route>
      </Routes>
    </PersonaGate>
  );
}

function useKop() {
  const k = useStore((s) => s.koperasi.find((x) => x.id === DEMO_KOPERASI_ID))!;
  const bookings = useStore(useShallow((s) => s.bookings.filter((b) => b.koperasiId === DEMO_KOPERASI_ID)));
  const members = useStore(useShallow((s) => s.members.filter((m) => m.koperasiId === DEMO_KOPERASI_ID)));
  return { k, bookings, members };
}

function exportReport(k: { shortName: string; slug: string }, bookings: Booking[], members: { id: string; name: string; memberNo: string }[]) {
  const rows = bookings.map((b) => {
    const m = members.find((x) => x.id === b.memberId);
    return [b.ref, m?.memberNo ?? '', b.payer.name, b.names.length, b.total.toFixed(2), paidAmount(b).toFixed(2), b.plan === 'instalment' ? `${b.instalment?.months} bulan` : 'Penuh', STATUS[effectiveStatus(b)].label, nextDue(b) ? fmtDate(nextDue(b)!.due) : ''];
  });
  downloadFile(`laporan-ahli-${k.slug}.csv`, toCsv([['Rujukan', 'No. ahli', 'Nama', 'Bahagian', 'Jumlah (RM)', 'Dibayar (RM)', 'Pelan', 'Status', 'Ansuran seterusnya'], ...rows]));
  toast({ title: 'Laporan ahli dimuat turun', body: `${rows.length} tempahan` });
}

function Overview() {
  const { k, bookings, members } = useKop();
  const confirmed = bookings.filter(isConfirmed);
  const participants = new Set(confirmed.map((b) => b.memberId)).size;
  const rate = k.memberCount ? (participants / k.memberCount) * 100 : 0;
  const arrears = confirmed.filter((b) => effectiveStatus(b) === 'tertunggak');
  return (
    <div>
      <PageHeader eyebrow={k.name} title="Ringkasan" sub="Paparan baca sahaja. Program diuruskan oleh Biro Angkasa." actions={<Button variant="outline" onClick={() => exportReport(k, bookings, members)}><Download className="h-4 w-4" /> Muat turun laporan ahli</Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="brand" label="Jualan (diterima)" value={rm(confirmed.reduce((a, b) => a + paidAmount(b), 0))} />
        <Stat label="Ahli menyertai" value={`${participants} / ${num(k.memberCount)}`} />
        <Stat label="Kadar penyertaan" value={`${rate.toFixed(1)}%`} />
        <Stat label="Tertunggak" value={arrears.length} />
      </div>
      <Card className="mt-5">
        <CardHeader title="Penyertaan ahli" />
        <Progress value={rate * 5} tone="gold" />
        <p className="mt-2 text-sm text-ink-3">Sasaran contoh: 20% ahli. Kongsi pautan koperasi untuk meningkatkan penyertaan.</p>
      </Card>
      {arrears.length > 0 && <Notice tone="warn" className="mt-5" title={`${arrears.length} ahli mempunyai ansuran tertunggak`}>Biro Angkasa menghantar peringatan e-mel. Koperasi boleh membantu menghubungi ahli.</Notice>}
    </div>
  );
}

function MemberBookings() {
  const { k, bookings, members } = useKop();
  const [st, setSt] = useState('');
  const [drawer, setDrawer] = useState<string | null>(null);
  const list = bookings.filter((b) => !st || effectiveStatus(b) === st);
  const cols: Column<Booking>[] = [
    { key: 'r', header: 'Rujukan', render: (b) => <span className="font-mono text-xs font-semibold text-brand">{b.ref}</span>, sort: (b) => b.ref },
    { key: 'n', header: 'Ahli', render: (b) => <div><p className="font-medium">{b.payer.name}</p><p className="text-xs text-ink-3">{members.find((m) => m.id === b.memberId)?.memberNo}</p></div>, sort: (b) => b.payer.name },
    { key: 'p', header: 'Pelan', render: (b) => (b.plan === 'instalment' ? `Ansuran ${b.instalment?.months} bulan` : 'Bayar penuh') },
    { key: 'd', header: 'Dibayar', align: 'right', render: (b) => <span><Money v={paidAmount(b)} /> <span className="text-xs text-ink-3">/ {rm(b.total)}</span></span> },
    { key: 'nx', header: 'Ansuran seterusnya', render: (b) => (nextDue(b) ? fmtDate(nextDue(b)!.due) : '—'), hideOnMobile: true },
    { key: 's', header: 'Status', render: (b) => <StatusChip status={effectiveStatus(b)} /> },
    { key: 'c', header: 'Tarikh', render: (b) => fmtDate(b.createdAt), sort: (b) => b.createdAt },
  ];
  return (
    <div>
      <PageHeader title="Tempahan ahli" sub={`Ahli ${k.shortName} yang menyertai program ANGKASA.`} actions={<Button variant="outline" onClick={() => exportReport(k, bookings, members)}><Download className="h-4 w-4" /> Muat turun laporan</Button>} />
      <DataTable rows={list} columns={cols} rowKey={(b) => b.ref} onRowClick={(b) => setDrawer(b.ref)} search={(b) => `${b.ref} ${b.payer.name}`} initialSort={{ key: 'c', dir: 'desc' }} toolbar={<FilterSelect label="Status" value={st} onChange={setSt} options={[{ value: '', label: 'Semua status' }, ...['dibayar', 'ansuran_aktif', 'tertunggak', 'menunggu_bayaran'].map((s) => ({ value: s, label: STATUS[s].label }))]} />} />
      <BookingDrawer bookingRef={drawer} onClose={() => setDrawer(null)} actor={k.shortName} />
    </div>
  );
}

function LinkPage() {
  const { k, bookings } = useKop();
  const link = useStore((s) => s.shareLinks.find((l) => l.id === `lnk_${k.id}`));
  const viaLink = bookings.filter((b) => b.source === 'koperasi_link' && isConfirmed(b));
  return (
    <div>
      <PageHeader title="Pautan & QR" sub="Kongsi pautan koperasi dengan ahli melalui WhatsApp, e-mel atau poster." />
      <div className="max-w-xl">
        <ShareLinkCard title={`Program qurban ahli ${k.shortName}`} path={`/k/${k.slug}`} waText={`Assalamualaikum ahli ${k.shortName}. Program qurban 1448H kini dibuka, bayar penuh atau ansuran:`} stats={{ clicks: link?.clicks ?? 0, bookings: viaLink.length, sales: viaLink.reduce((a, b) => a + paidAmount(b), 0) }} />
      </div>
    </div>
  );
}
