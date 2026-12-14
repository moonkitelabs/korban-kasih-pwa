import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LocateFixed, SlidersHorizontal, X } from 'lucide-react';
import { useListedProgrammes, minPrice } from '@/store/selectors';
import { Button, cx, EmptyState, Select, Tabs } from '@/components/ui';
import { ProgrammeCard } from './shared';
import { distanceKm, MOCK_USER_GEO } from '@/data/programmes';
import type { Stream } from '@/data/types';
import { toast } from '@/store/store';

type StreamFilter = 'semua' | Stream;

export default function Listing() {
  const [params, setParams] = useSearchParams();
  const stream = (params.get('aliran') as StreamFilter) || 'semua';
  const all = useListedProgrammes();
  const [country, setCountry] = useState('');
  const [state, setState] = useState('');
  const [animal, setAnimal] = useState('');
  const [price, setPrice] = useState('');
  const [sort, setSort] = useState<'tutup' | 'harga' | 'dekat'>('tutup');
  const [locating, setLocating] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const countries = [...new Set(all.filter((p) => p.country).map((p) => p.country!))];
  const states = [...new Set(all.filter((p) => p.stream === 'komuniti').map((p) => `${p.district}, ${p.state}`))];

  const list = useMemo(() => {
    let r = all.filter((p) => stream === 'semua' || p.stream === stream);
    if (country) r = r.filter((p) => p.country === country);
    if (state) r = r.filter((p) => `${p.district}, ${p.state}` === state);
    if (animal) r = r.filter((p) => p.packages.some((x) => (animal === 'lembu' ? x.type === 'bahagian_lembu' || x.type === 'seekor_lembu' : x.type === animal)));
    if (price) {
      const [lo, hi] = price.split('-').map(Number);
      r = r.filter((p) => minPrice(p) >= lo && minPrice(p) <= hi);
    }
    const withDist = r.map((p) => ({ p, d: p.geo ? distanceKm(MOCK_USER_GEO, p.geo) : undefined }));
    if (sort === 'dekat') withDist.sort((a, b) => (a.d ?? 9999) - (b.d ?? 9999));
    else if (sort === 'harga') withDist.sort((a, b) => minPrice(a.p) - minPrice(b.p));
    else withDist.sort((a, b) => a.p.closeDate.localeCompare(b.p.closeDate));
    return withDist;
  }, [all, stream, country, state, animal, price, sort]);

  const setStream = (v: StreamFilter) => {
    const n = new URLSearchParams(params);
    if (v === 'semua') n.delete('aliran');
    else n.set('aliran', v);
    setParams(n, { replace: true });
    setCountry('');
    setState('');
    if (v !== 'komuniti' && sort === 'dekat') setSort('tutup');
  };

  const nearMe = () => {
    setLocating(true);
    setTimeout(() => {
      setLocating(false);
      setSort('dekat');
      if (stream !== 'komuniti') setStream('komuniti');
      setSort('dekat');
      toast({ title: 'Lokasi dikesan (contoh)', body: MOCK_USER_GEO.label, tone: 'info' });
    }, 700);
  };

  const activeFilters = [country, state, animal, price].filter(Boolean).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-10">
      <h1 className="text-3xl font-semibold md:text-4xl">Program qurban</h1>
      <p className="mt-1 text-ink-3">Semua program daripada penganjur yang disahkan oleh platform.</p>

      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Tabs<StreamFilter>
          value={stream}
          onChange={setStream}
          items={[
            { value: 'semua', label: 'Semua' },
            { value: 'luar_negara', label: 'Luar negara' },
            { value: 'komuniti', label: 'Komuniti' },
            { value: 'angkasa', label: 'ANGKASA' },
          ]}
        />
        <div className="flex gap-2">
          <Button variant={sort === 'dekat' ? 'primary' : 'outline'} onClick={nearMe} disabled={locating}>
            <LocateFixed className={cx('h-4 w-4', locating && 'animate-spin')} />
            {locating ? 'Mengesan lokasi…' : 'Berhampiran saya'}
          </Button>
          <Button variant="outline" className="md:hidden" onClick={() => setShowFilters(!showFilters)}>
            <SlidersHorizontal className="h-4 w-4" /> Penapis {activeFilters ? `(${activeFilters})` : ''}
          </Button>
        </div>
      </div>

      <div className={cx('mt-4 grid gap-3 rounded-[18px] border border-line bg-white p-4 md:grid md:grid-cols-5', !showFilters && 'hidden md:grid')}>
        {(stream === 'semua' || stream === 'luar_negara') && (
          <label className="text-sm font-semibold">
            Negara
            <Select value={country} onChange={(e) => setCountry(e.target.value)} className="mt-1">
              <option value="">Semua negara</option>
              {countries.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </label>
        )}
        {(stream === 'semua' || stream === 'komuniti') && (
          <label className="text-sm font-semibold">
            Negeri / daerah
            <Select value={state} onChange={(e) => setState(e.target.value)} className="mt-1">
              <option value="">Semua kawasan</option>
              {states.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </label>
        )}
        <label className="text-sm font-semibold">
          Jenis haiwan
          <Select value={animal} onChange={(e) => setAnimal(e.target.value)} className="mt-1">
            <option value="">Semua</option>
            <option value="lembu">Lembu</option>
            <option value="kambing">Kambing</option>
          </Select>
        </label>
        <label className="text-sm font-semibold">
          Julat harga (dari)
          <Select value={price} onChange={(e) => setPrice(e.target.value)} className="mt-1">
            <option value="">Semua harga</option>
            <option value="0-400">Bawah RM 400</option>
            <option value="400-800">RM 400 – RM 800</option>
            <option value="800-99999">Melebihi RM 800</option>
          </Select>
        </label>
        <label className="text-sm font-semibold">
          Susun
          <Select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="mt-1">
            <option value="tutup">Tarikh tutup terdekat</option>
            <option value="harga">Harga terendah</option>
            <option value="dekat">Berhampiran saya</option>
          </Select>
        </label>
      </div>
      {activeFilters > 0 && (
        <button
          className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
          onClick={() => {
            setCountry('');
            setState('');
            setAnimal('');
            setPrice('');
          }}
        >
          <X className="h-4 w-4" /> Kosongkan penapis
        </button>
      )}

      {sort === 'dekat' && (
        <p className="mt-4 flex items-center gap-2 text-sm text-ink-3">
          <LocateFixed className="h-4 w-4 text-brand" /> Disusun mengikut jarak dari <strong className="text-ink">{MOCK_USER_GEO.label}</strong>
        </p>
      )}

      <p className="mb-4 mt-6 text-sm font-semibold text-ink-3">{list.length} program dijumpai</p>
      {list.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map(({ p, d }) => (
            <ProgrammeCard key={p.id} p={p} distance={sort === 'dekat' ? d : undefined} />
          ))}
        </div>
      ) : (
        <EmptyState title="Tiada program sepadan" sub="Cuba kosongkan penapis atau pilih aliran lain." />
      )}
    </div>
  );
}
