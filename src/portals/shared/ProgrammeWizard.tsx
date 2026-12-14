import { useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useStore, toast } from '@/store/store';
import { Button, Card, Checkbox, Field, ImagePlaceholder, Input, Notice, RadioCard, Select, Textarea, Toggle } from '@/components/ui';
import { Stepper } from '@/components/widgets';
import { PKG_LABEL, STREAM_LONG } from '@/lib/labels';
import { slugify, uid } from '@/lib/ids';
import { rm } from '@/lib/money';
import type { Package, PackageType, Programme, Stream } from '@/data/types';

const STEPS = ['Aliran & lokasi', 'Pakej & kuota', 'Tarikh', 'Bayaran & daging', 'Agihan & media', 'Semak'];

const CURRENCY: Record<string, { code: string; perRM: number }> = {
  Kemboja: { code: 'KHR', perRM: 920 },
  Bangladesh: { code: 'BDT', perRM: 26 },
  Tanzania: { code: 'TZS', perRM: 560 },
};

export function ProgrammeWizard({ organiserId, onDone, onCancel, existing }: { organiserId: string; onDone: (p: Programme) => void; onCancel: () => void; existing?: Programme }) {
  const org = useStore((s) => s.organisers.find((o) => o.id === organiserId))!;
  const save = useStore((s) => s.saveProgramme);
  const allowed: Stream[] = org.streams;
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Programme>(
    existing ?? {
      id: uid('prg'),
      organiserId,
      stream: allowed[0],
      title: '',
      slug: '',
      locationLabel: '',
      description: '',
      packages: [],
      openDate: new Date().toISOString().slice(0, 10),
      closeDate: '2027-05-10',
      slaughterDates: ['2027-05-27'],
      distributionPlan: '',
      paymentOptions: { full: true, instalment: allowed[0] === 'angkasa', months: allowed[0] === 'angkasa' ? [3, 6, 10] : [], bpa: allowed[0] === 'angkasa' },
      meatOption: allowed[0] === 'komuniti',
      audience: allowed[0] === 'angkasa' ? 'members_only' : 'public',
      status: 'draft',
      coverLabel: 'Foto program',
      implementerIds: [],
      createdAt: new Date().toISOString(),
      pickupSlots: [],
    },
  );
  const set = (patch: Partial<Programme>) => setP((x) => ({ ...x, ...patch }));
  const setStream = (s: Stream) =>
    set({
      stream: s,
      meatOption: s === 'komuniti',
      audience: s === 'angkasa' ? 'members_only' : 'public',
      paymentOptions: { full: true, instalment: s === 'angkasa', months: s === 'angkasa' ? [3, 6, 10] : [], bpa: s === 'angkasa' },
    });

  const sample = () => {
    if (p.stream === 'luar_negara')
      setP({
        ...p,
        title: 'Qurban Bangladesh 1448H',
        country: 'Bangladesh',
        region: "Cox's Bazar",
        locationLabel: "Cox's Bazar, Bangladesh",
        description: 'Qurban untuk kampung nelayan dan kem pelarian sekitar Cox\'s Bazar bersama rakan lapangan tempatan.',
        packages: [
          { id: uid('pkg'), type: 'bahagian_lembu', price: 360, quota: 140 },
          { id: uid('pkg'), type: 'seekor_lembu', price: 2520, quota: 6, localCost: 52000 },
          { id: uid('pkg'), type: 'kambing', price: 660, quota: 40, localCost: 12500 },
        ],
        currency: CURRENCY.Bangladesh,
        distributionPlan: 'Agihan kepada sekitar 900 keluarga di 7 kampung.',
        coverLabel: "Foto Cox's Bazar",
      });
    else
      setP({
        ...p,
        title: p.stream === 'angkasa' ? 'Program Qurban Ahli Koperasi (Fasa 2)' : `Qurban Qariah ${org.shortName} 1448H`,
        mosque: org.shortName,
        district: org.district ?? 'Kajang',
        state: org.state,
        locationLabel: p.stream === 'angkasa' ? 'Seluruh Malaysia, pelaksana Rumah Sembelihan Mitra Halal' : `${org.shortName}, ${org.district ?? org.state}`,
        description: 'Ibadah qurban qariah dengan sembelihan di tapak masjid pada pagi Aidiladha.',
        packages: p.stream === 'angkasa' ? [{ id: uid('pkg'), type: 'bahagian_lembu', price: 750, quota: 210 }] : [
          { id: uid('pkg'), type: 'bahagian_lembu', price: 760, quota: 70 },
          { id: uid('pkg'), type: 'kambing', price: 1200, quota: 12 },
        ],
        slaughterTime: '8:30 pagi',
        pickupInfo: 'Ambil di dewan masjid. Bawa bekas sendiri.',
        pickupSlots: ['10 Zulhijjah, 3:00–5:00 petang'],
        distributionPlan: 'Agihan kepada asnaf qariah dan rumah kebajikan berhampiran.',
        coverLabel: `Foto ${org.shortName}`,
      });
  };

  const addPkg = (type: PackageType) => set({ packages: [...p.packages, { id: uid('pkg'), type, price: type === 'kambing' ? 800 : type === 'seekor_lembu' ? 2800 : 400, quota: type === 'bahagian_lembu' ? 70 : 10 }] });
  const updPkg = (id: string, patch: Partial<Package>) => set({ packages: p.packages.map((x) => (x.id === id ? { ...x, ...patch } : x)) });

  const valid = [
    p.title.trim().length > 4 && (p.stream === 'luar_negara' ? !!p.country : p.stream === 'angkasa' || !!p.mosque),
    p.packages.length > 0 && p.packages.every((x) => x.price > 0 && x.quota > 0),
    !!p.openDate && !!p.closeDate && !!p.slaughterDates[0] && p.closeDate <= p.slaughterDates[0],
    p.paymentOptions.full || p.paymentOptions.instalment,
    true,
    true,
  ];

  const finish = (submit: boolean) => {
    const loc =
      p.stream === 'luar_negara' ? `${p.region ? p.region + ', ' : ''}${p.country}` : p.stream === 'angkasa' ? p.locationLabel || 'Seluruh Malaysia' : `${p.mosque}${p.district ? ', ' + p.district : ''}`;
    const iso = (d: string) => (d.length === 10 ? `${d}T08:00:00+08:00` : d);
    const final: Programme = {
      ...p,
      slug: p.slug || `${slugify(p.title)}-${p.id.slice(-4)}`,
      locationLabel: loc,
      openDate: iso(p.openDate),
      closeDate: iso(p.closeDate),
      slaughterDates: p.slaughterDates.map(iso),
      status: submit ? 'submitted' : 'draft',
      submittedAt: submit ? new Date().toISOString() : undefined,
      changes: [
        existing ? 'Kemas kini program' : 'Program baharu',
        ...p.packages.map((x) => `${PKG_LABEL[x.type]} ${rm(x.price)} · kuota ${x.quota}`),
        p.paymentOptions.instalment ? `Ansuran ${p.paymentOptions.months.join('/')} bulan${p.paymentOptions.bpa ? ' + BPA' : ''}` : 'Bayar penuh sahaja',
      ],
      implementerIds: p.implementerIds.length ? p.implementerIds : useStore.getState().implementers.filter((i) => i.organiserIds.includes(organiserId)).slice(0, 1).map((i) => i.id),
    };
    save(final);
    toast({ title: submit ? 'Program dihantar untuk kelulusan' : 'Draf disimpan', body: final.title });
    onDone(final);
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1"><Stepper steps={STEPS} current={step} onStepClick={setStep} /></div>
        <Button variant="soft" size="sm" onClick={sample}><Sparkles className="h-4 w-4" /> Isi data contoh</Button>
      </div>
      <Card className="p-6">
        {step === 0 && (
          <div className="space-y-5">
            <div>
              <p className="mb-2 text-sm font-semibold">Aliran</p>
              <div className="grid gap-3 md:grid-cols-3">
                {allowed.map((s) => <RadioCard key={s} name="stream" checked={p.stream === s} onSelect={() => setStream(s)} title={STREAM_LONG[s]} />)}
              </div>
            </div>
            <Field label="Tajuk program" htmlFor="pt" required><Input id="pt" value={p.title} onChange={(e) => set({ title: e.target.value })} placeholder="cth. Qurban Kemboja 1448H" /></Field>
            {p.stream === 'luar_negara' ? (
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Negara" htmlFor="pc" required>
                  <Select id="pc" value={p.country ?? ''} onChange={(e) => set({ country: e.target.value, currency: CURRENCY[e.target.value] })}>
                    <option value="">Pilih negara</option>
                    {Object.keys(CURRENCY).map((c) => <option key={c}>{c}</option>)}
                  </Select>
                </Field>
                <Field label="Wilayah / kawasan" htmlFor="pr"><Input id="pr" value={p.region ?? ''} onChange={(e) => set({ region: e.target.value })} /></Field>
              </div>
            ) : p.stream === 'komuniti' ? (
              <div className="grid gap-4 md:grid-cols-3">
                <Field label="Masjid / tempat sembelihan" htmlFor="pm" required><Input id="pm" value={p.mosque ?? ''} onChange={(e) => set({ mosque: e.target.value })} /></Field>
                <Field label="Daerah" htmlFor="pd"><Input id="pd" value={p.district ?? ''} onChange={(e) => set({ district: e.target.value })} /></Field>
                <Field label="Negeri" htmlFor="ps"><Input id="ps" value={p.state ?? ''} onChange={(e) => set({ state: e.target.value })} /></Field>
              </div>
            ) : (
              <Field label="Lokasi & pelaksana" htmlFor="pl"><Input id="pl" value={p.locationLabel} onChange={(e) => set({ locationLabel: e.target.value })} placeholder="Seluruh Malaysia, pelaksana …" /></Field>
            )}
            <Field label="Penerangan" htmlFor="pdsc"><Textarea id="pdsc" value={p.description} onChange={(e) => set({ description: e.target.value })} /></Field>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-4">
            {p.packages.map((x) => (
              <div key={x.id} className="grid items-end gap-3 rounded-2xl bg-cream p-4 md:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
                <p className="font-semibold md:pb-3">{PKG_LABEL[x.type]}</p>
                <Field label="Harga (RM)" htmlFor={`pp${x.id}`}><Input id={`pp${x.id}`} type="number" value={x.price} onChange={(e) => updPkg(x.id, { price: Number(e.target.value) })} /></Field>
                <Field label={x.type === 'bahagian_lembu' ? 'Kuota (bahagian)' : 'Kuota (ekor)'} htmlFor={`pq${x.id}`}><Input id={`pq${x.id}`} type="number" value={x.quota} onChange={(e) => updPkg(x.id, { quota: Number(e.target.value) })} /></Field>
                {p.stream === 'luar_negara' && x.type !== 'bahagian_lembu' ? (
                  <Field label={`Kos tempatan (${p.currency?.code ?? '—'})`} htmlFor={`pk${x.id}`}><Input id={`pk${x.id}`} type="number" value={x.localCost ?? ''} onChange={(e) => updPkg(x.id, { localCost: Number(e.target.value) })} /></Field>
                ) : <div />}
                <button className="mb-1 inline-flex h-11 w-11 items-center justify-center rounded-full text-bad hover:bg-bad-bg" aria-label="Buang pakej" onClick={() => set({ packages: p.packages.filter((y) => y.id !== x.id) })}><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              {(['bahagian_lembu', 'seekor_lembu', 'kambing'] as PackageType[]).filter((t) => !p.packages.some((x) => x.type === t)).filter((t) => p.stream !== 'angkasa' || t === 'bahagian_lembu').map((t) => (
                <Button key={t} variant="outline" size="sm" onClick={() => addPkg(t)}><Plus className="h-4 w-4" /> {PKG_LABEL[t]}</Button>
              ))}
            </div>
            {p.stream === 'luar_negara' && <p className="text-xs text-ink-3">Kos tempatan digunakan untuk laporan margin dalam Kewangan. Kos bahagian lembu dikira daripada kos seekor.</p>}
          </div>
        )}
        {step === 2 && (
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Tarikh dibuka" htmlFor="od"><Input id="od" type="date" value={p.openDate.slice(0, 10)} onChange={(e) => set({ openDate: e.target.value })} /></Field>
            <Field label="Tarikh tutup" htmlFor="cd"><Input id="cd" type="date" value={p.closeDate.slice(0, 10)} onChange={(e) => set({ closeDate: e.target.value })} /></Field>
            <Field label="Tarikh sembelihan" htmlFor="sd" error={!valid[2] ? 'Tarikh tutup mesti sebelum tarikh sembelihan.' : undefined}><Input id="sd" type="date" value={p.slaughterDates[0].slice(0, 10)} onChange={(e) => set({ slaughterDates: [e.target.value] })} /></Field>
            {p.stream !== 'luar_negara' && <Field label="Masa sembelihan" htmlFor="st"><Input id="st" value={p.slaughterTime ?? ''} onChange={(e) => set({ slaughterTime: e.target.value })} placeholder="8:00 pagi" /></Field>}
          </div>
        )}
        {step === 3 && (
          <div className="space-y-5">
            <div className="space-y-3">
              <Checkbox checked={p.paymentOptions.full} onChange={(v) => set({ paymentOptions: { ...p.paymentOptions, full: v } })}>Bayar penuh</Checkbox>
              <Checkbox checked={p.paymentOptions.instalment} onChange={(v) => p.stream === 'angkasa' && set({ paymentOptions: { ...p.paymentOptions, instalment: v } })}>
                Ansuran bulanan {p.stream !== 'angkasa' && <span className="text-ink-3">(hanya untuk program ANGKASA)</span>}
              </Checkbox>
            </div>
            {p.stream === 'angkasa' && p.paymentOptions.instalment && (
              <div className="rounded-2xl bg-cream p-4">
                <p className="mb-2 text-sm font-semibold">Tempoh ansuran dibenarkan</p>
                <div className="flex flex-wrap gap-4">
                  {[3, 6, 10].map((m) => (
                    <Checkbox key={m} checked={p.paymentOptions.months.includes(m)} onChange={(v) => set({ paymentOptions: { ...p.paymentOptions, months: v ? [...p.paymentOptions.months, m].sort((a, b) => a - b) : p.paymentOptions.months.filter((x) => x !== m) } })}>{m} bulan</Checkbox>
                  ))}
                </div>
                <div className="mt-4"><Toggle checked={!!p.paymentOptions.bpa} onChange={(v) => set({ paymentOptions: { ...p.paymentOptions, bpa: v } })} label="Benarkan potongan gaji (BPA) — tertakluk kepada persetujuan Biro Angkasa" /></div>
                <p className="mt-3 text-xs text-ink-3">Tempoh yang tidak sempat selesai 7 hari sebelum tarikh sembelihan akan dikelabukan untuk peserta.</p>
              </div>
            )}
            {p.stream === 'komuniti' && (
              <div className="space-y-4 rounded-2xl bg-cream p-4">
                <Toggle checked={p.meatOption} onChange={(v) => set({ meatOption: v })} label="Benarkan pilihan daging (agih semua / ambil 1/3)" />
                <Field label="Maklumat pengambilan" htmlFor="pi"><Input id="pi" value={p.pickupInfo ?? ''} onChange={(e) => set({ pickupInfo: e.target.value })} /></Field>
                <Field label="Slot pengambilan (satu setiap baris)" htmlFor="slots"><Textarea id="slots" value={(p.pickupSlots ?? []).join('\n')} onChange={(e) => set({ pickupSlots: e.target.value.split('\n').filter(Boolean) })} /></Field>
              </div>
            )}
          </div>
        )}
        {step === 4 && (
          <div className="space-y-4">
            <Field label="Pelan agihan" htmlFor="dp"><Textarea id="dp" value={p.distributionPlan} onChange={(e) => set({ distributionPlan: e.target.value })} placeholder="Lokasi, anggaran keluarga, cara agihan" /></Field>
            <p className="text-sm font-semibold">Media program</p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <ImagePlaceholder label="Gambar utama" className="aspect-video" />
              <ImagePlaceholder label="Galeri 1" className="aspect-video" tone="cream" />
              <ImagePlaceholder label="Galeri 2" className="aspect-video" tone="cream" />
              <ImagePlaceholder label="Video promosi" className="aspect-video" tone="gold" />
            </div>
            <p className="text-xs text-ink-3">Muat naik media akan disediakan dalam versi sebenar.</p>
          </div>
        )}
        {step === 5 && (
          <div className="space-y-4">
            <Notice tone="info">Program akan disemak oleh pasukan platform sebelum disiarkan. Selepas aktif, pakej dan harga dikunci.</Notice>
            <dl className="grid gap-3 text-sm md:grid-cols-2">
              <div className="rounded-xl bg-cream p-3"><dt className="text-ink-3">Tajuk</dt><dd className="font-semibold">{p.title || '—'}</dd></div>
              <div className="rounded-xl bg-cream p-3"><dt className="text-ink-3">Aliran</dt><dd className="font-semibold">{STREAM_LONG[p.stream]}</dd></div>
              <div className="rounded-xl bg-cream p-3"><dt className="text-ink-3">Pakej</dt><dd className="font-semibold">{p.packages.map((x) => `${PKG_LABEL[x.type]} ${rm(x.price)}`).join(' · ') || '—'}</dd></div>
              <div className="rounded-xl bg-cream p-3"><dt className="text-ink-3">Tarikh</dt><dd className="font-semibold">{p.openDate.slice(0, 10)} → {p.closeDate.slice(0, 10)} · sembelihan {p.slaughterDates[0].slice(0, 10)}</dd></div>
            </dl>
            {!valid.every(Boolean) && <Notice tone="warn">Sesetengah maklumat belum lengkap. Semak langkah bertanda.</Notice>}
          </div>
        )}
        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-between">
          <Button variant="ghost" onClick={() => (step === 0 ? onCancel() : setStep(step - 1))}><ArrowLeft className="h-4 w-4" /> {step === 0 ? 'Batal' : 'Kembali'}</Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={() => setStep(step + 1)} disabled={!valid[step]}>Teruskan <ArrowRight className="h-4 w-4" /></Button>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" onClick={() => finish(false)}>Simpan draf</Button>
              <Button onClick={() => finish(true)} disabled={!valid.every(Boolean)}>Hantar untuk kelulusan</Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
