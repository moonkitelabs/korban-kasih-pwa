import { useShallow } from 'zustand/react/shallow';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Camera, Printer, Shuffle, UserCog } from 'lucide-react';
import { useStore, toast } from '@/store/store';
import { DataTable, FilterSelect, type Column } from '@/components/DataTable';
import { Badge, Button, Card, EmptyState, PageHeader, Progress, Select, StatusChip } from '@/components/ui';
import { Modal } from '@/components/overlays';
import { ANIMAL_FLOW, STATUS } from '@/lib/labels';
import { fmtDateLong } from '@/lib/dates';
import type { Animal, AnimalStatus } from '@/data/types';
import { useOrg } from './useOrg';

export function Animals() {
  const org = useOrg()!;
  const programmes = useStore(useShallow((s) => s.programmes.filter((p) => p.organiserId === org.id && (p.status === 'live' || p.status === 'closed'))));
  const animalsAll = useStore((s) => s.animals);
  const bookings = useStore((s) => s.bookings);
  const implementers = useStore(useShallow((s) => s.implementers.filter((i) => i.organiserIds.includes(org.id))));
  const setStatus = useStore((s) => s.setAnimalStatus);
  const assign = useStore((s) => s.assignImplementer);
  const autoAllocate = useStore((s) => s.autoAllocate);
  const [prog, setProg] = useState(programmes.find((p) => p.status === 'live')?.id ?? '');
  const [st, setSt] = useState('');
  const [assignOpen, setAssignOpen] = useState(false);
  const [impl, setImpl] = useState(implementers[0]?.id ?? '');
  const pids = new Set(programmes.map((p) => p.id));
  const fill = useMemo(() => {
    const m = new Map<string, number>();
    for (const b of bookings) for (const a of b.allocations) m.set(a.tag, (m.get(a.tag) ?? 0) + 1);
    return m;
  }, [bookings]);
  const list = animalsAll.filter((a) => pids.has(a.programmeId) && (!prog || a.programmeId === prog) && (!st || a.status === st));

  const cols: Column<Animal>[] = [
    { key: 'tag', header: 'Tag', render: (a) => <span className="font-mono font-bold text-brand">{a.tag}</span>, sort: (a) => a.tag },
    { key: 'type', header: 'Jenis', render: (a) => (a.type === 'kambing' ? 'Kambing' : a.wholeBookingRef ? 'Lembu (seekor)' : 'Lembu') },
    { key: 'prog', header: 'Program', render: (a) => <span className="text-xs">{programmes.find((p) => p.id === a.programmeId)?.title}</span>, hideOnMobile: true },
    {
      key: 'fill',
      header: 'Pengisian',
      render: (a) => (
        <div className="w-28">
          <p className="text-xs font-semibold">{fill.get(a.tag) ?? 0}/{a.capacity}</p>
          <Progress value={((fill.get(a.tag) ?? 0) / a.capacity) * 100} />
        </div>
      ),
      sort: (a) => (fill.get(a.tag) ?? 0) / a.capacity,
    },
    {
      key: 'status',
      header: 'Status (kemas kini manual)',
      render: (a) => (
        <select
          aria-label={`Status ${a.tag}`}
          value={a.status}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            setStatus(a.tag, e.target.value as AnimalStatus, org.shortName);
            toast({ title: `${a.tag}: ${STATUS[e.target.value].label}`, body: 'Halaman semakan peserta dikemas kini.' });
          }}
          className="min-h-9 rounded-full border border-line bg-white px-3 text-sm font-semibold"
        >
          {ANIMAL_FLOW.map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
        </select>
      ),
      sort: (a) => ANIMAL_FLOW.indexOf(a.status),
    },
    { key: 'media', header: 'Media', align: 'center', render: (a) => <span className="inline-flex items-center gap-1 text-sm"><Camera className="h-4 w-4 text-ink-3" />{a.media.filter((m) => m.uploaded).length}</span>, sort: (a) => a.media.length },
    { key: 'impl', header: 'Pelaksana', render: (a) => <span className="text-xs">{implementers.find((i) => i.id === a.implementerId)?.organisation ?? <Badge tone="warn">Belum ditetapkan</Badge>}</span>, hideOnMobile: true },
  ];

  return (
    <div>
      <PageHeader
        title="Haiwan"
        sub="Setiap haiwan mempunyai tag. Bahagian diisi sehingga 7 sebelum tag baharu dibuka."
        actions={
          <>
            <Button variant="outline" onClick={() => setAssignOpen(true)}><UserCog className="h-4 w-4" /> Tetapkan pelaksana</Button>
            <Button onClick={() => { const n = autoAllocate(prog || programmes[0]?.id); toast({ title: 'Agihan automatik selesai', body: n ? `${n} nama diagih ke haiwan.` : 'Semua tempahan berbayar telah diagih.' }); }}><Shuffle className="h-4 w-4" /> Agih automatik</Button>
          </>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {ANIMAL_FLOW.map((s) => (
          <Card key={s} className="p-4">
            <StatusChip status={s} />
            <p className="tabular mt-2 text-2xl font-bold">{animalsAll.filter((a) => pids.has(a.programmeId) && (!prog || a.programmeId === prog) && a.status === s).length}</p>
          </Card>
        ))}
      </div>
      <DataTable
        rows={list}
        columns={cols}
        rowKey={(a) => a.tag}
        search={(a) => a.tag}
        searchPlaceholder="Cari tag…"
        pageSize={12}
        toolbar={
          <>
            <FilterSelect label="Program" value={prog} onChange={setProg} options={[{ value: '', label: 'Semua program' }, ...programmes.map((p) => ({ value: p.id, label: p.title }))]} />
            <FilterSelect label="Status" value={st} onChange={setSt} options={[{ value: '', label: 'Semua status' }, ...ANIMAL_FLOW.map((s) => ({ value: s, label: STATUS[s].label }))]} />
          </>
        }
      />
      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Tetapkan pelaksana" footer={<><Button variant="ghost" onClick={() => setAssignOpen(false)}>Batal</Button><Button disabled={!impl} onClick={() => { assign(list.map((a) => a.tag), impl); setAssignOpen(false); toast({ title: `${list.length} haiwan ditetapkan`, body: implementers.find((i) => i.id === impl)?.organisation }); }}>Tetapkan {list.length} haiwan</Button></>}>
        <p className="mb-3 text-sm text-ink-3">Semua haiwan dalam paparan semasa ({list.length}) akan ditetapkan kepada pelaksana dipilih.</p>
        <Select value={impl} onChange={(e) => setImpl(e.target.value)} aria-label="Pelaksana">
          {implementers.map((i) => <option key={i.id} value={i.id}>{i.organisation} ({i.country})</option>)}
        </Select>
      </Modal>
    </div>
  );
}

export function Lafaz() {
  const org = useOrg()!;
  const [params, setParams] = useSearchParams();
  const programmes = useStore(useShallow((s) => s.programmes.filter((p) => p.organiserId === org.id)));
  const pids = new Set(programmes.map((p) => p.id));
  const animals = useStore(useShallow((s) => s.animals.filter((a) => pids.has(a.programmeId) && a.status !== 'diagihkan')));
  const bookings = useStore((s) => s.bookings);
  const tag = params.get('tag') ?? animals.find((a) => a.status === 'sedia')?.tag ?? animals[0]?.tag;
  const a = animals.find((x) => x.tag === tag);
  const p = programmes.find((x) => x.id === a?.programmeId);
  const names = a
    ? bookings.flatMap((b) => b.allocations.map((al, i) => ({ al, name: b.names[i], ref: b.ref })).filter((x) => x.al.tag === a.tag)).sort((x, y) => x.al.shareNo - y.al.shareNo)
    : [];
  return (
    <div>
      <div className="no-print">
        <PageHeader title="Senarai lafaz" sub="Pilih haiwan untuk mencetak senarai nama bagi lafaz niat semasa sembelihan." actions={<Button onClick={() => window.print()} disabled={!a}><Printer className="h-4 w-4" /> Cetak</Button>} />
        <div className="mb-5 max-w-sm">
          <Select aria-label="Pilih haiwan" value={tag ?? ''} onChange={(e) => setParams({ tag: e.target.value })}>
            {animals.map((x) => <option key={x.tag} value={x.tag}>{x.tag} · {x.type === 'kambing' ? 'Kambing' : 'Lembu'} · {STATUS[x.status].label}</option>)}
          </Select>
        </div>
      </div>
      {!a || !p ? (
        <EmptyState title="Tiada haiwan" />
      ) : (
        <div className="mx-auto max-w-[800px] rounded-2xl border border-line bg-white p-8 print:border-0 print:p-0">
          <div className="flex items-start justify-between border-b-2 border-ink pb-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-ink-3">Senarai lafaz qurban</p>
              <h1 className="font-display text-3xl font-bold">{a.type === 'kambing' ? 'Kambing' : 'Lembu'} {a.tag}</h1>
              <p className="text-sm">{p.title}</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-semibold">{org.name}</p>
              <p>{p.country ? `${p.region}, ${p.country}` : p.locationLabel}</p>
              <p>{fmtDateLong(p.slaughterDates[0])}</p>
            </div>
          </div>
          <p className="mt-4 text-sm italic text-ink-2">"Sahaja aku menyembelih qurban ini bagi pihak nama-nama berikut kerana Allah Taala."</p>
          <table className="mt-4 w-full text-[15px]">
            <thead><tr className="border-b border-ink text-left text-xs uppercase tracking-wide"><th className="w-12 py-2">No.</th><th className="py-2">Nama peserta</th><th className="w-28 py-2">Rujukan</th></tr></thead>
            <tbody>
              {Array.from({ length: a.capacity }).map((_, i) => {
                const n = names.find((x) => x.al.shareNo === i + 1);
                return (
                  <tr key={i} className="border-b border-line">
                    <td className="py-3 font-bold">{i + 1}</td>
                    <td className="py-3 font-medium">{n?.name ?? <span className="text-ink-3">— belum diisi —</span>}</td>
                    <td className="py-3 font-mono text-xs">{n?.ref ?? ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="mt-12 grid grid-cols-2 gap-10 text-sm">
            <div><div className="h-12 border-b border-ink" /><p className="mt-1">Tandatangan penyembelih</p></div>
            <div><div className="h-12 border-b border-ink" /><p className="mt-1">Saksi / wakil penganjur</p></div>
          </div>
        </div>
      )}
    </div>
  );
}
