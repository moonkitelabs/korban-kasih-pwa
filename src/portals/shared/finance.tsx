import { useShallow } from 'zustand/react/shallow';
import { useMemo, useState } from 'react';
import { Download, FileText, Mail, Printer, RotateCcw } from 'lucide-react';
import { useStore, toast } from '@/store/store';
import { totals, useTxRows, type TxRow } from '@/store/selectors';
import { DataTable, FilterSelect, type Column } from '@/components/DataTable';
import { Badge, Button, Card, KeyVal, Money, StatusChip } from '@/components/ui';
import { Drawer, Modal } from '@/components/overlays';
import { InstalmentTable } from '@/components/InstalmentTable';
import { PKG_LABEL, SOURCE_LABEL, STREAM_LABEL } from '@/lib/labels';
import { fmtDate, fmtDateTime } from '@/lib/dates';
import { rm, localMoney } from '@/lib/money';
import { effectiveStatus, paidAmount } from '@/lib/booking';
import { sumSplits } from '@/lib/fees';
import { downloadFile, toCsv } from '@/lib/share';
import { maskEmail, trackingPath } from '@/lib/ids';
import type { Booking, Settlement } from '@/data/types';
import { Link } from 'react-router-dom';

const METHOD: Record<string, string> = { fpx: 'FPX', card: 'Kad', duitnow: 'DuitNow AutoDebit', bpa: 'Potongan gaji' };

export function LedgerTable({
  scope,
  showOrganiser,
  exportName,
  showPlatformNet,
}: {
  scope?: (r: TxRow) => boolean;
  showOrganiser?: boolean;
  exportName?: string;
  showPlatformNet?: boolean;
}) {
  const rows = useTxRows(scope);
  const organisers = useStore((s) => s.organisers);
  const agents = useStore((s) => s.agents);
  const [org, setOrg] = useState('');
  const [stream, setStream] = useState('');
  const [source, setSource] = useState('');
  const [agent, setAgent] = useState('');
  const [settle, setSettle] = useState('');
  const [period, setPeriod] = useState('');
  const [drawer, setDrawer] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!org || r.organiser.id === org) &&
          (!stream || r.programme.stream === stream) &&
          (!source || r.booking.source === source) &&
          (!agent || r.booking.agentCode === agent) &&
          (!settle || r.tx.settlement === settle) &&
          (!period || r.tx.paidAt.slice(0, 7) === period),
      ),
    [rows, org, stream, source, agent, settle, period],
  );
  const t = totals(filtered);
  const months = [...new Set(rows.map((r) => r.tx.paidAt.slice(0, 7)))].sort().reverse();
  const orgOptions = [...new Set(rows.map((r) => r.organiser.id))];

  const cols: Column<TxRow>[] = [
    { key: 'date', header: 'Tarikh', render: (r) => <span className="whitespace-nowrap">{fmtDate(r.tx.paidAt)}</span>, sort: (r) => r.tx.paidAt },
    {
      key: 'ref',
      header: 'Rujukan',
      render: (r) => (
        <div>
          <span className="font-mono text-xs font-semibold text-brand">{r.booking.ref}</span>
          {r.tx.instalmentNo && <span className="ml-1 text-xs text-ink-3">ans. {r.tx.instalmentNo}</span>}
          <p className="max-w-[180px] truncate text-xs text-ink-3">{r.booking.payer.name}</p>
        </div>
      ),
      sort: (r) => r.booking.ref,
    },
    ...(showOrganiser ? [{ key: 'org', header: 'Penganjur', render: (r: TxRow) => <span className="text-xs">{r.organiser.shortName}</span>, sort: (r: TxRow) => r.organiser.shortName }] : []),
    { key: 'src', header: 'Sumber', render: (r) => <span className="text-xs">{SOURCE_LABEL[r.booking.source]}{r.booking.agentCode ? ` · ${r.booking.agentCode}` : ''}</span>, hideOnMobile: true },
    { key: 'gross', header: 'Kasar', align: 'right', render: (r) => (r.split.refunded ? <Badge>Dipulangkan</Badge> : <Money v={r.split.gross} strong />), sort: (r) => r.split.gross },
    { key: 'gw', header: 'Caj gerbang', align: 'right', render: (r) => <Money v={r.split.gateway} className="text-ink-3" /> },
    { key: 'pf', header: 'Yuran platform', align: 'right', render: (r) => <Money v={r.split.platform} />, sort: (r) => r.split.platform },
    { key: 'ag', header: 'Komisen ejen', align: 'right', render: (r) => (r.split.agent ? <Money v={r.split.agent} /> : <span className="text-ink-3">—</span>) },
    ...(showPlatformNet ? [] : []),
    { key: 'net', header: 'Bersih penganjur', align: 'right', render: (r) => <Money v={r.split.net} strong className="text-brand" />, sort: (r) => r.split.net },
    { key: 'st', header: 'Penyelesaian', render: (r) => <StatusChip status={r.tx.settlement} /> },
  ];

  const exportCsv = () => {
    const head = ['Tarikh', 'Rujukan', 'Ansuran', 'Pembayar', 'Penganjur', 'Program', 'Aliran', 'Sumber', 'Ejen', 'Kaedah', 'Kasar (RM)', 'Caj gerbang (RM)', 'Yuran platform (RM)', 'Komisen ejen (RM)', 'Bersih penganjur (RM)', 'Penyelesaian', 'Dipulangkan'];
    const body = filtered.map((r) => [
      fmtDateTime(r.tx.paidAt),
      r.booking.ref,
      r.tx.instalmentNo ?? '',
      r.booking.payer.name,
      r.organiser.name,
      r.programme.title,
      STREAM_LABEL[r.programme.stream],
      SOURCE_LABEL[r.booking.source],
      r.booking.agentCode ?? '',
      METHOD[r.tx.method],
      r.split.refunded ? 0 : r.tx.gross.toFixed(2),
      r.split.gateway.toFixed(2),
      r.split.platform.toFixed(2),
      r.split.agent.toFixed(2),
      r.split.net.toFixed(2),
      r.tx.settlement,
      r.split.refunded ? 'Ya' : '',
    ]);
    body.push(['JUMLAH', '', '', '', '', '', '', '', '', '', t.gross.toFixed(2), t.gateway.toFixed(2), t.platform.toFixed(2), t.agent.toFixed(2), t.net.toFixed(2), '', '']);
    downloadFile(`${exportName ?? 'transaksi'}-${new Date().toISOString().slice(0, 10)}.csv`, toCsv([head, ...body]));
    toast({ title: 'CSV dimuat turun', body: `${filtered.length} transaksi` });
  };

  return (
    <>
      <DataTable
        rows={filtered}
        columns={cols}
        rowKey={(r) => r.tx.id}
        onRowClick={(r) => setDrawer(r.booking.ref)}
        search={(r) => `${r.booking.ref} ${r.booking.payer.name} ${r.booking.agentCode ?? ''} ${r.programme.title}`}
        searchPlaceholder="Cari rujukan, nama, ejen…"
        initialSort={{ key: 'date', dir: 'desc' }}
        dense
        toolbar={
          <>
            {showOrganiser && (
              <FilterSelect label="Penganjur" value={org} onChange={setOrg} options={[{ value: '', label: 'Semua penganjur' }, ...orgOptions.map((id) => ({ value: id, label: organisers.find((o) => o.id === id)?.shortName ?? id }))]} />
            )}
            {showOrganiser && <FilterSelect label="Aliran" value={stream} onChange={setStream} options={[{ value: '', label: 'Semua aliran' }, { value: 'luar_negara', label: 'Luar negara' }, { value: 'komuniti', label: 'Komuniti' }, { value: 'angkasa', label: 'ANGKASA' }]} />}
            <FilterSelect label="Sumber" value={source} onChange={setSource} options={[{ value: '', label: 'Semua sumber' }, ...Object.entries(SOURCE_LABEL).map(([v, l]) => ({ value: v, label: l }))]} />
            <FilterSelect label="Ejen" value={agent} onChange={setAgent} options={[{ value: '', label: 'Semua ejen' }, ...agents.map((a) => ({ value: a.code, label: a.code }))]} />
            <FilterSelect label="Bulan" value={period} onChange={setPeriod} options={[{ value: '', label: 'Semua tarikh' }, ...months.map((m) => ({ value: m, label: m }))]} />
            <FilterSelect label="Penyelesaian" value={settle} onChange={setSettle} options={[{ value: '', label: 'Semua status' }, { value: 'belum', label: 'Belum diselesaikan' }, { value: 'diselesaikan', label: 'Diselesaikan' }]} />
            {exportName && (
              <Button size="sm" variant="outline" onClick={exportCsv} className="ml-auto">
                <Download className="h-4 w-4" /> Eksport CSV
              </Button>
            )}
          </>
        }
        footer={
          <tr className="border-t-2 border-line bg-soft/60 font-semibold">
            <td className="px-3 py-3" colSpan={showOrganiser ? 4 : 3}>
              Jumlah ({filtered.length} transaksi)
            </td>
            <td className="px-3 py-3 text-right"><Money v={t.gross} /></td>
            <td className="px-3 py-3 text-right"><Money v={t.gateway} /></td>
            <td className="px-3 py-3 text-right"><Money v={t.platform} /></td>
            <td className="px-3 py-3 text-right"><Money v={t.agent} /></td>
            <td className="px-3 py-3 text-right text-brand"><Money v={t.net} /></td>
            <td />
          </tr>
        }
      />
      <BookingDrawer bookingRef={drawer} onClose={() => setDrawer(null)} />
    </>
  );
}

export function BookingDrawer({ bookingRef, onClose, actor = 'Penganjur' }: { bookingRef: string | null; onClose: () => void; actor?: string }) {
  const b = useStore((s) => s.bookings.find((x) => x.ref === bookingRef));
  const p = useStore((s) => s.programmes.find((x) => x.id === b?.programmeId));
  const refund = useStore((s) => s.refundBooking);
  const rows = useTxRows();
  const [confirm, setConfirm] = useState(false);
  if (!b || !p) return null;
  const st = effectiveStatus(b);
  const txs = rows.filter((r) => r.booking.ref === b.ref);
  const t = sumSplits(txs.map((r) => r.split));
  const pkg = p.packages.find((x) => x.id === b.packageId);
  return (
    <Drawer
      open={!!bookingRef}
      onClose={onClose}
      title={`Tempahan ${b.ref}`}
      wide
      footer={
        <>
          <Button variant="outline" onClick={() => toast({ title: 'E-mel dihantar semula', body: `Resit & pautan semakan ke ${maskEmail(b.payer.email)}` })}>
            <Mail className="h-4 w-4" /> Hantar semula e-mel
          </Button>
          {(st === 'dibayar' || st === 'ansuran_aktif' || st === 'tertunggak') && (
            <Button variant="danger" onClick={() => setConfirm(true)}>
              <RotateCcw className="h-4 w-4" /> Tanda pemulangan
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip status={st} />
          <Badge>{SOURCE_LABEL[b.source]}{b.agentCode ? ` · ${b.agentCode}` : ''}</Badge>
          <Badge tone="info">{b.plan === 'instalment' ? `Ansuran ${b.instalment?.months} bulan` : 'Bayar penuh'}</Badge>
        </div>
        <Card>
          <p className="font-semibold">{p.title}</p>
          <p className="text-sm text-ink-3">{pkg ? PKG_LABEL[pkg.type] : ''} × {b.units} · {rm(b.total)}</p>
          <ol className="mt-3 space-y-1 text-sm">
            {b.names.map((n, i) => (
              <li key={i} className="flex justify-between gap-2 rounded-lg bg-cream px-3 py-1.5">
                <span>{i + 1}. {n}</span>
                <span className="text-ink-3">{b.allocations[i] ? `${b.allocations[i].tag} · ${b.allocations[i].shareNo}` : '—'}</span>
              </li>
            ))}
          </ol>
          {b.meatOption && <p className="mt-2 text-sm">Daging: <strong>{b.meatOption === 'ambil_1_3' ? `Ambil 1/3 (${b.pickupSlot})` : 'Agih semua'}</strong></p>}
          <Link to={trackingPath(b.ref, b.token)} target="_blank" className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">Buka halaman semakan peserta</Link>
        </Card>
        <Card>
          <p className="mb-1 font-semibold">Pembayar</p>
          <KeyVal k="Nama" v={b.payer.name} />
          <KeyVal k="Telefon" v={b.payer.phone} />
          <KeyVal k="E-mel" v={b.payer.email} />
          {b.cameVia && <KeyVal k="Datang melalui" v={b.cameVia} />}
        </Card>
        <Card>
          <p className="mb-1 font-semibold">Bayaran</p>
          <KeyVal k="Diterima" v={`${rm(paidAmount(b))} / ${rm(b.total)}`} />
          <KeyVal k="Yuran platform" v={rm(t.platform)} />
          <KeyVal k="Komisen ejen" v={rm(t.agent)} />
          <KeyVal k="Caj gerbang" v={rm(t.gateway)} />
          <KeyVal k="Bersih penganjur" v={<span className="text-brand">{rm(t.net)}</span>} />
          {b.instalment && <div className="mt-3"><InstalmentTable items={b.instalment.schedule} /></div>}
        </Card>
        <Card>
          <p className="mb-2 font-semibold">Sejarah status</p>
          <ol className="space-y-2 text-sm">
            {[...b.history].reverse().map((h, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
                <div>
                  <p className="font-medium">{h.label}</p>
                  <p className="text-xs text-ink-3">{fmtDateTime(h.at)} · {h.by}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Tanda sebagai dipulangkan?"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>Batal</Button>
            <Button variant="danger" onClick={() => { refund(b.ref, actor); setConfirm(false); toast({ title: 'Tempahan ditanda dipulangkan', body: 'Yuran platform dan komisen ejen diterbalikkan.' }); }}>Ya, pulangkan</Button>
          </>
        }
      >
        <p className="text-sm text-ink-2">Bayaran {rm(paidAmount(b))} akan ditanda dipulangkan. Yuran platform dan komisen ejen bagi tempahan ini akan diterbalikkan, dan nama dikeluarkan daripada haiwan.</p>
      </Modal>
    </Drawer>
  );
}

export function SettlementTable({ organiserId, admin }: { organiserId?: string; admin?: boolean }) {
  const settlements = useStore(useShallow((s) => s.settlements.filter((x) => !organiserId || x.organiserId === organiserId)));
  const organisers = useStore((s) => s.organisers);
  const markPaid = useStore((s) => s.markSettlementPaid);
  const rows = useTxRows();
  const [view, setView] = useState<Settlement | null>(null);
  const figures = (s: Settlement) => sumSplits(rows.filter((r) => r.tx.batchId === s.id).map((r) => r.split));
  const cols: Column<Settlement>[] = [
    ...(admin ? [{ key: 'org', header: 'Penganjur', render: (s: Settlement) => organisers.find((o) => o.id === s.organiserId)?.shortName, sort: (s: Settlement) => s.organiserId }] : []),
    { key: 'period', header: 'Tempoh', render: (s) => <span className="font-medium">{s.period}</span>, sort: (s) => s.from },
    { key: 'gross', header: 'Kasar', align: 'right', render: (s) => <Money v={figures(s).gross} /> },
    { key: 'fees', header: 'Yuran & caj', align: 'right', render: (s) => <Money v={figures(s).platform + figures(s).gateway} /> },
    { key: 'agent', header: 'Komisen', align: 'right', render: (s) => <Money v={figures(s).agent} /> },
    { key: 'net', header: 'Bersih dibayar', align: 'right', render: (s) => <Money v={figures(s).net} strong className="text-brand" /> },
    { key: 'st', header: 'Status', render: (s) => <StatusChip status={s.status} /> },
    {
      key: 'act',
      header: '',
      align: 'right',
      render: (s) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setView(s); }}><FileText className="h-4 w-4" /> Muat turun penyata</Button>
          {admin && s.status === 'diproses' && (
            <Button size="sm" onClick={(e) => { e.stopPropagation(); markPaid(s.id); toast({ title: 'Penyelesaian ditanda dibayar', body: s.period }); }}>Tanda dibayar</Button>
          )}
        </div>
      ),
    },
  ];
  return (
    <>
      <DataTable rows={settlements} columns={cols} rowKey={(s) => s.id} initialSort={{ key: 'period', dir: 'desc' }} />
      {view && <StatementModal s={view} onClose={() => setView(null)} />}
    </>
  );
}

export function StatementModal({ s, onClose }: { s: Settlement; onClose: () => void }) {
  const org = useStore((st) => st.organisers.find((o) => o.id === s.organiserId))!;
  const brand = useStore((st) => st.platform.brandName);
  const rows = useTxRows((r) => r.tx.batchId === s.id);
  const t = totals(rows);
  return (
    <Modal open onClose={onClose} title="Penyata penyelesaian" size="lg" footer={<Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Cetak / PDF</Button>}>
      <div className="rounded-2xl border border-line p-5 text-sm">
        <div className="flex flex-wrap justify-between gap-3 border-b border-line pb-3">
          <div>
            <p className="font-display text-xl font-bold text-brand">{brand}</p>
            <p className="text-ink-3">Penyata penyelesaian kepada penganjur</p>
          </div>
          <div className="text-right">
            <p className="font-semibold">{org.name}</p>
            <p className="text-ink-3">{org.regNo}</p>
            <p className="text-ink-3">{org.bank.bankName} {org.bank.accountMasked}</p>
          </div>
        </div>
        <div className="grid gap-2 py-3 sm:grid-cols-3">
          <KeyVal k="Tempoh" v={s.period} />
          <KeyVal k="Status" v={<StatusChip status={s.status} />} />
          <KeyVal k="Tarikh bayar" v={s.paidAt ? fmtDate(s.paidAt) : '—'} />
        </div>
        <table className="w-full">
          <tbody>
            {[
              ['Jumlah kutipan kasar', t.gross],
              ['Tolak: caj gerbang pembayaran', -t.gateway],
              ['Tolak: yuran platform', -t.platform],
              ['Tolak: komisen ejen', -t.agent],
            ].map(([k, v]) => (
              <tr key={k as string} className="border-b border-line">
                <td className="py-2">{k}</td>
                <td className="tabular py-2 text-right">{rm(v as number)}</td>
              </tr>
            ))}
            <tr className="font-bold">
              <td className="py-3">Bersih dibayar kepada penganjur</td>
              <td className="tabular py-3 text-right text-brand">{rm(t.net)}</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-2 text-xs text-ink-3">{rows.length} transaksi. Penyata penuh (PDF) dijana dalam versi sebenar.</p>
      </div>
    </Modal>
  );
}

/** Foreign programmes: collected vs local cost */
export function ForeignMargin({ organiserId }: { organiserId: string }) {
  const programmes = useStore(useShallow((s) => s.programmes.filter((p) => p.organiserId === organiserId && p.stream === 'luar_negara' && p.status === 'live')));
  const animals = useStore((s) => s.animals);
  const rows = useTxRows((r) => r.organiser.id === organiserId);
  if (!programmes.length) return null;
  return (
    <Card>
      <h3 className="mb-1 text-lg font-semibold">Kos tempatan & margin (luar negara)</h3>
      <p className="mb-4 text-sm text-ink-3">Kos haiwan dalam mata wang tempatan berbanding kutipan bersih. Kadar tukaran ialah contoh.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-ink-3">
            <tr><th className="py-2">Program</th><th className="py-2 text-right">Haiwan</th><th className="py-2 text-right">Kos tempatan</th><th className="py-2 text-right">Kos (RM)</th><th className="py-2 text-right">Bersih diterima</th><th className="py-2 text-right">Margin</th></tr>
          </thead>
          <tbody>
            {programmes.map((p) => {
              const an = animals.filter((a) => a.programmeId === p.id);
              const local = an.reduce((x, a) => x + (a.localCost ?? 0), 0);
              const costRm = p.currency ? local / p.currency.perRM : 0;
              const net = rows.filter((r) => r.programme.id === p.id).reduce((x, r) => x + r.split.net, 0);
              const margin = net - costRm;
              return (
                <tr key={p.id} className="border-t border-line">
                  <td className="py-2.5 font-medium">{p.title}</td>
                  <td className="py-2.5 text-right">{an.length}</td>
                  <td className="tabular py-2.5 text-right">{p.currency ? localMoney(local, p.currency.code) : '—'}</td>
                  <td className="py-2.5 text-right"><Money v={costRm} /></td>
                  <td className="py-2.5 text-right"><Money v={net} /></td>
                  <td className="py-2.5 text-right"><Money v={margin} strong className={margin >= 0 ? 'text-brand' : 'text-bad'} /> <span className="text-xs text-ink-3">({net ? Math.round((margin / net) * 100) : 0}%)</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function bookingsTableCols(programmes: { id: string; title: string; packages: { id: string; type: keyof typeof PKG_LABEL }[] }[]): Column<Booking>[] {
  return [
    { key: 'ref', header: 'Rujukan', render: (b) => <span className="font-mono text-xs font-semibold text-brand">{b.ref}</span>, sort: (b) => b.ref },
    { key: 'payer', header: 'Pembayar', render: (b) => <div><p className="font-medium">{b.payer.name}</p><p className="text-xs text-ink-3">{b.names.length} nama</p></div>, sort: (b) => b.payer.name },
    { key: 'prog', header: 'Program / pakej', render: (b) => { const p = programmes.find((x) => x.id === b.programmeId); const pk = p?.packages.find((x) => x.id === b.packageId); return <div><p className="max-w-[200px] truncate text-xs">{p?.title}</p><p className="text-xs text-ink-3">{pk ? PKG_LABEL[pk.type] : ''} × {b.units}</p></div>; }, hideOnMobile: true },
    { key: 'src', header: 'Sumber', render: (b) => <span className="text-xs">{SOURCE_LABEL[b.source]}{b.agentCode ? ` · ${b.agentCode}` : ''}</span>, hideOnMobile: true },
    { key: 'total', header: 'Jumlah', align: 'right', render: (b) => <Money v={b.total} />, sort: (b) => b.total },
    { key: 'date', header: 'Tarikh', render: (b) => fmtDate(b.createdAt), sort: (b) => b.createdAt },
    { key: 'st', header: 'Status', render: (b) => <StatusChip status={effectiveStatus(b)} />, sort: (b) => effectiveStatus(b) },
  ];
}
