import { useShallow } from 'zustand/react/shallow';
import { useState } from 'react';
import { Camera, MapPin, Truck } from 'lucide-react';
import { useStore } from '@/store/store';
import { totals, useTxRows } from '@/store/selectors';
import { DataTable, FilterSelect } from '@/components/DataTable';
import { Card, CardHeader, EmptyState, ImagePlaceholder, PageHeader, Stat, Tabs, Badge } from '@/components/ui';
import { BookingDrawer, bookingsTableCols, ForeignMargin, LedgerTable, SettlementTable } from '@/portals/shared/finance';
import { effectiveStatus } from '@/lib/booking';
import { SOURCE_LABEL, STATUS } from '@/lib/labels';
import { fmtDate } from '@/lib/dates';
import { num, rm } from '@/lib/money';
import { useOrg } from './useOrg';

export function Bookings({ organiserId }: { organiserId?: string }) {
  const org = useOrg();
  const oid = organiserId ?? org!.id;
  const programmes = useStore(useShallow((s) => s.programmes.filter((p) => p.organiserId === oid)));
  const all = useStore((s) => s.bookings);
  const agents = useStore((s) => s.agents);
  const [status, setStatus] = useState('');
  const [prog, setProg] = useState('');
  const [source, setSource] = useState('');
  const [agent, setAgent] = useState('');
  const [month, setMonth] = useState('');
  const [drawer, setDrawer] = useState<string | null>(null);
  const pids = new Set(programmes.map((p) => p.id));
  const mine = all.filter((b) => pids.has(b.programmeId));
  const list = mine.filter(
    (b) =>
      (!status || effectiveStatus(b) === status) &&
      (!prog || b.programmeId === prog) &&
      (!source || b.source === source) &&
      (!agent || b.agentCode === agent) &&
      (!month || b.createdAt.slice(0, 7) === month),
  );
  const months = [...new Set(mine.map((b) => b.createdAt.slice(0, 7)))].sort().reverse();
  return (
    <div>
      <PageHeader title="Tempahan & bayaran" sub={`${mine.length} tempahan. Klik baris untuk butiran, sejarah status dan tindakan.`} />
      <DataTable
        rows={list}
        columns={bookingsTableCols(programmes)}
        rowKey={(b) => b.ref}
        onRowClick={(b) => setDrawer(b.ref)}
        search={(b) => `${b.ref} ${b.payer.name} ${b.payer.email} ${b.names.join(' ')}`}
        searchPlaceholder="Cari rujukan, nama, e-mel…"
        initialSort={{ key: 'date', dir: 'desc' }}
        toolbar={
          <>
            <FilterSelect label="Status" value={status} onChange={setStatus} options={[{ value: '', label: 'Semua status' }, ...['dibayar', 'menunggu_bayaran', 'ansuran_aktif', 'tertunggak', 'tamat_tempoh', 'dibatalkan', 'dipulangkan'].map((s) => ({ value: s, label: STATUS[s].label }))]} />
            {programmes.length > 1 && <FilterSelect label="Program" value={prog} onChange={setProg} options={[{ value: '', label: 'Semua program / pakej' }, ...programmes.map((p) => ({ value: p.id, label: p.title }))]} />}
            <FilterSelect label="Sumber" value={source} onChange={setSource} options={[{ value: '', label: 'Semua sumber' }, ...Object.entries(SOURCE_LABEL).map(([v, l]) => ({ value: v, label: l }))]} />
            <FilterSelect label="Ejen" value={agent} onChange={setAgent} options={[{ value: '', label: 'Semua ejen' }, ...agents.map((a) => ({ value: a.code, label: a.code }))]} />
            <FilterSelect label="Bulan" value={month} onChange={setMonth} options={[{ value: '', label: 'Semua tarikh' }, ...months.map((m) => ({ value: m, label: m }))]} />
          </>
        }
      />
      <BookingDrawer bookingRef={drawer} onClose={() => setDrawer(null)} />
    </div>
  );
}

export function Finance({ organiserId }: { organiserId?: string }) {
  const org = useOrg();
  const oid = organiserId ?? org!.id;
  const o = useStore((s) => s.organisers.find((x) => x.id === oid))!;
  const rows = useTxRows((r) => r.organiser.id === oid);
  const t = totals(rows);
  const unsettled = totals(rows.filter((r) => r.tx.settlement === 'belum'));
  const [tab, setTab] = useState<'lejar' | 'penyelesaian'>('lejar');
  return (
    <div>
      <PageHeader title="Kewangan" sub={`Semua bayaran melalui halaman bayaran platform. Penyelesaian ke ${o.bank.bankName} ${o.bank.accountMasked}.`} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat tone="brand" label="Kutipan kasar" value={rm(t.gross)} />
        <Stat label="Yuran platform" value={rm(t.platform)} />
        <Stat label="Komisen ejen" value={rm(t.agent)} />
        <Stat label="Bersih penganjur" value={rm(t.net)} />
        <Stat tone="gold" label="Belum diselesaikan" value={rm(unsettled.net)} />
      </div>
      <Tabs value={tab} onChange={setTab} className="mb-4 w-fit" items={[{ value: 'lejar', label: 'Lejar transaksi' }, { value: 'penyelesaian', label: 'Penyelesaian' }]} />
      {tab === 'lejar' ? <LedgerTable scope={(r) => r.organiser.id === oid} exportName={`lejar-${o.slug}`} /> : <SettlementTable organiserId={oid} />}
      <div className="mt-5"><ForeignMargin organiserId={oid} /></div>
    </div>
  );
}

export function Reports() {
  const org = useOrg()!;
  const programmes = useStore(useShallow((s) => s.programmes.filter((p) => p.organiserId === org.id)));
  const reports = useStore(useShallow((s) => s.reports.filter((r) => programmes.some((p) => p.id === r.programmeId))));
  const implementers = useStore((s) => s.implementers);
  return (
    <div>
      <PageHeader title="Laporan agihan" sub="Laporan dihantar oleh pelaksana dari lapangan dan dipaparkan kepada peserta." />
      {!reports.length && <EmptyState title="Belum ada laporan agihan" sub="Laporan akan muncul selepas pelaksana menghantar dari aplikasi pelaksana." icon={<Truck className="h-6 w-6" />} />}
      <div className="grid gap-4 lg:grid-cols-2">
        {[...reports].reverse().map((r) => (
          <Card key={r.id}>
            <CardHeader
              icon={<MapPin className="h-5 w-5" />}
              title={r.location}
              sub={`${programmes.find((p) => p.id === r.programmeId)?.title} · ${fmtDate(r.date)}`}
              action={r.queued ? <Badge tone="warn">Dalam baris gilir</Badge> : <Badge tone="ok">Diterima</Badge>}
            />
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-xl bg-cream p-2"><p className="font-bold">{num(r.families)}</p><p className="text-xs text-ink-3">keluarga</p></div>
              <div className="rounded-xl bg-cream p-2"><p className="font-bold">{num(r.packs)}</p><p className="text-xs text-ink-3">pek</p></div>
              <div className="rounded-xl bg-cream p-2"><p className="font-bold">{r.animalTags.length}</p><p className="text-xs text-ink-3">haiwan</p></div>
            </div>
            <p className="mt-3 text-xs text-ink-3">Haiwan: {r.animalTags.join(', ') || '—'} · oleh {implementers.find((i) => i.id === r.submittedBy)?.organisation}</p>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {Array.from({ length: r.photos }).map((_, i) => <ImagePlaceholder key={i} label={`F${i + 1}`} className="aspect-square" tone="cream" icon={<Camera className="h-4 w-4" />} />)}
            </div>
            {r.notes && <p className="mt-3 text-sm text-ink-2">{r.notes}</p>}
          </Card>
        ))}
      </div>
    </div>
  );
}
