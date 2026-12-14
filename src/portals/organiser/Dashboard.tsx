import { useShallow } from 'zustand/react/shallow';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Beef, Clock, Hourglass, PieChart, Plus, Wallet } from 'lucide-react';
import { useStore } from '@/store/store';
import { programmeFill, totals, useTxRows } from '@/store/selectors';
import { Card, CardHeader, LinkButton, Money, Notice, PageHeader, Stat, StatusChip } from '@/components/ui';
import { MoneyBarChart } from '@/components/charts';
import { BookingDrawer } from '@/portals/shared/finance';
import { effectiveStatus, isConfirmed } from '@/lib/booking';
import { SOURCE_LABEL, STREAM_LABEL } from '@/lib/labels';
import { fmtDate, monthKey, monthLabelFromKey, relTime } from '@/lib/dates';
import { num, rm, rmShort } from '@/lib/money';
import { useOrg } from './useOrg';

export function Dashboard() {
  const org = useOrg()!;
  const programmes = useStore(useShallow((s) => s.programmes.filter((p) => p.organiserId === org.id)));
  const bookingsAll = useStore((s) => s.bookings);
  const animals = useStore((s) => s.animals);
  const rows = useTxRows((r) => r.organiser.id === org.id);
  const [drawer, setDrawer] = useState<string | null>(null);
  const pids = new Set(programmes.map((p) => p.id));
  const bookings = bookingsAll.filter((b) => pids.has(b.programmeId));
  const t = totals(rows);
  const shares = bookings.filter(isConfirmed).reduce((a, b) => a + b.names.length, 0);
  const myAnimals = animals.filter((a) => pids.has(a.programmeId));
  const full = myAnimals.filter((a) => a.status !== 'mengisi').length;
  const pending = bookings.filter((b) => effectiveStatus(b) === 'menunggu_bayaran');

  const months = [...new Set(rows.map((r) => monthKey(r.tx.paidAt)))].sort();
  const srcData = months.map((m) => {
    const o: Record<string, string | number> = { label: monthLabelFromKey(m) };
    for (const s of ['direct', 'organiser_link', 'agent_link', 'koperasi_link'])
      o[s] = Math.round(rows.filter((r) => monthKey(r.tx.paidAt) === m && r.booking.source === s).reduce((a, r) => a + r.split.gross, 0));
    return o;
  });
  const srcKeys = (['direct', 'organiser_link', 'agent_link', 'koperasi_link'] as const).filter((k) => rows.some((r) => r.booking.source === k)).map((k) => ({ key: k, label: SOURCE_LABEL[k] }));
  const recent = [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);

  return (
    <div>
      <PageHeader eyebrow={org.name} title="Papan pemuka" sub="Ringkasan jualan, haiwan dan bayaran bagi program anda." actions={org.status === 'approved' ? <LinkButton to="/penganjur/program/baru"><Plus className="h-4 w-4" /> Cipta program</LinkButton> : undefined} />
      {org.status === 'pending' && (
        <Notice tone="warn" className="mb-5" title="Menunggu kelulusan platform">
          Pasukan platform sedang menyemak dokumen anda. Anda boleh menyediakan program sekarang; program akan disiarkan selepas penganjur dan program diluluskan.
        </Notice>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat tone="brand" label="Jualan kasar" value={rmShort(t.gross)} icon={<Wallet className="h-5 w-5" />} />
        <Stat label="Bersih kepada penganjur" value={rmShort(t.net)} sub={`selepas yuran ${rm(t.platform)}`} />
        <Stat label="Bahagian dijual" value={num(shares)} icon={<PieChart className="h-5 w-5" />} />
        <Stat label="Haiwan penuh" value={`${full} / ${myAnimals.length}`} icon={<Beef className="h-5 w-5" />} />
        <Stat label="Bayaran tertunda" value={pending.length} sub="pautan 48 jam aktif" icon={<Hourglass className="h-5 w-5" />} />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Jualan mengikut sumber" sub="Terus, pautan penganjur dan ejen" />
          {srcData.length ? <MoneyBarChart data={srcData} keys={srcKeys} stacked /> : <p className="py-16 text-center text-sm text-ink-3">Tiada jualan lagi.</p>}
        </Card>
        <Card>
          <CardHeader title="Program" action={<Link to="/penganjur/program" className="text-sm font-semibold text-brand hover:underline">Semua</Link>} />
          <ul className="space-y-3">
            {programmes.map((p) => {
              const f = programmeFill(p, bookingsAll);
              return (
                <li key={p.id}>
                  <Link to={`/penganjur/program/${p.id}`} className="block rounded-xl border border-line p-3 hover:bg-cream">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-semibold">{p.title}</p>
                      <StatusChip status={p.status} />
                    </div>
                    <p className="text-xs text-ink-3">{STREAM_LABEL[p.stream]} · {f.pct}% diisi · tutup {fmtDate(p.closeDate)}</p>
                  </Link>
                </li>
              );
            })}
            {!programmes.length && <li className="text-sm text-ink-3">Belum ada program.</li>}
          </ul>
        </Card>
      </div>
      <Card className="mt-5" pad={false}>
        <div className="p-5 pb-2"><CardHeader title="Tempahan terkini" action={<Link to="/penganjur/tempahan" className="text-sm font-semibold text-brand hover:underline">Semua tempahan</Link>} /></div>
        <ul>
          {recent.map((b) => (
            <li key={b.ref}>
              <button onClick={() => setDrawer(b.ref)} className="flex w-full items-center gap-3 border-t border-line px-5 py-3 text-left hover:bg-cream">
                <span className="font-mono text-xs font-semibold text-brand">{b.ref}</span>
                <span className="min-w-0 flex-1 truncate text-sm">{b.payer.name} · {b.names.length} nama{b.agentCode ? ` · ejen ${b.agentCode}` : ''}</span>
                <span className="hidden text-xs text-ink-3 sm:inline"><Clock className="mr-1 inline h-3.5 w-3.5" />{relTime(b.createdAt)}</span>
                <Money v={b.total} className="text-sm" />
                <StatusChip status={effectiveStatus(b)} />
              </button>
            </li>
          ))}
        </ul>
      </Card>
      <BookingDrawer bookingRef={drawer} onClose={() => setDrawer(null)} />
    </div>
  );
}
