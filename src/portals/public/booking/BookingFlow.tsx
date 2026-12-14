import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronDown, History, Lock, Minus, Plus, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useStore } from '@/store/store';
import { soldByPackage } from '@/store/selectors';
import { AntiScamNotice, Button, Checkbox, cx, EmptyState, Field, Input, LinkButton, Notice, RadioCard, Select, VerifiedBadge } from '@/components/ui';
import { Stepper } from '@/components/widgets';
import { InstalmentTable } from '@/components/InstalmentTable';
import { Modal } from '@/components/overlays';
import { OtpInput } from '@/components/widgets';
import { MemberVerify } from './MemberVerify';
import { PKG_LABEL } from '@/lib/labels';
import { rm } from '@/lib/money';
import { fmtDate } from '@/lib/dates';
import { applyNameHint, buildInstalment, instalmentDeadline, isListed, monthsFit, nameHint, sharesFor } from '@/lib/booking';
import { agentValidFor, freshAttribution } from '@/lib/agents';
import type { Booking, InstalmentPlan, Package } from '@/data/types';
import { DEMO_OTP } from '@/brand';
import { maskEmail } from '@/lib/ids';

const CAME_VIA = ['Orang awam', 'Masjid', 'Koperasi', 'Ejen', 'Lain-lain'];

export default function BookingFlow() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const presetNames = (location.state as { names?: string[] } | null)?.names;
  const p = useStore((s) => s.programmes.find((x) => x.slug === slug));
  const org = useStore((s) => s.organisers.find((o) => o.id === p?.organiserId));
  const bookings = useStore((s) => s.bookings);
  const agents = useStore((s) => s.agents);
  const members = useStore((s) => s.members);
  const koperasi = useStore((s) => s.koperasi);
  const attributionRaw = useStore((s) => s.attribution);
  const verifiedMemberId = useStore((s) => s.verifiedMemberId);
  const createBooking = useStore((s) => s.createBooking);
  const persona = useStore((s) => s.persona);

  const isAngkasa = p?.stream === 'angkasa';
  const attribution = freshAttribution(attributionRaw);
  const attributedAgent = attribution?.agentCode ? agents.find((a) => a.code === attribution.agentCode) : undefined;
  const lockedAgent = p && agentValidFor(attributedAgent, p.organiserId) ? attributedAgent : undefined;

  const steps = isAngkasa ? ['Pengesahan ahli', 'Pakej', 'Nama peserta', 'Maklumat pembayar', 'Semak & bayar', 'Bayaran'] : ['Pakej', 'Nama peserta', 'Maklumat pembayar', 'Semak & bayar', 'Bayaran'];
  const [step, setStep] = useState(0);
  const sold = useMemo(() => (p ? soldByPackage(bookings, p.id) : new Map()), [bookings, p]);

  const presetPkg = presetNames && p ? p.packages.find((x) => x.type === 'bahagian_lembu' || x.type === 'unta') : undefined;
  const [pkgId, setPkgId] = useState(presetPkg?.id ?? p?.packages[0]?.id ?? '');
  const [units, setUnits] = useState(presetPkg ? Math.min(7, presetNames!.length) : 1);
  const [meat, setMeat] = useState<Booking['meatOption']>(p?.meatOption ? 'agih_semua' : undefined);
  const [slot, setSlot] = useState(p?.pickupSlots?.[0] ?? '');
  const [names, setNames] = useState<string[]>(presetPkg ? presetNames!.slice(0, 7) : ['']);
  const [memberId, setMemberId] = useState<string | undefined>(isAngkasa ? verifiedMemberId : undefined);
  const member = members.find((m) => m.id === memberId);
  const demoMember = persona.key === 'member' ? members.find((m) => m.id === 'mem_KGS_23') : undefined;
  const [payer, setPayer] = useState({ name: '', phone: '', email: '', email2: '' });
  const [agentInput, setAgentInput] = useState('');
  const [cameVia, setCameVia] = useState(lockedAgent ? 'Ejen' : attribution?.koperasiId ? 'Koperasi' : '');
  const [consent, setConsent] = useState(false);
  const [wakalah, setWakalah] = useState(false);
  const [plan, setPlan] = useState<'full' | 'instalment'>(isAngkasa ? 'instalment' : 'full');
  const [months, setMonths] = useState(6);
  const [method, setMethod] = useState<InstalmentPlan['method']>('DuitNow AutoDebit');
  const [touched, setTouched] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [reuseOpen, setReuseOpen] = useState(false);

  if (!p || !org) return <div className="mx-auto max-w-xl px-4 py-16"><EmptyState title="Program tidak dijumpai" action={<LinkButton to="/program">Lihat program</LinkButton>} /></div>;
  if (!isListed(p, org)) return <div className="mx-auto max-w-xl px-4 py-16"><EmptyState title="Program ini belum dibuka untuk tempahan" action={<LinkButton to="/program">Lihat program lain</LinkButton>} /></div>;

  const pkg = p.packages.find((x) => x.id === pkgId) ?? p.packages[0];
  const shares = sharesFor(pkg, units);
  const total = pkg.price * units;
  const maxUnits = (x: Package) => {
    const left = Math.max(0, x.quota - (sold.get(x.id) ?? 0));
    const cap = x.type === 'bahagian_lembu' ? 7 : x.type === 'seekor_lembu' ? 2 : 5;
    return Math.max(0, Math.min(cap, left));
  };
  const syncNames = (n: number) => setNames((prev) => Array.from({ length: n }, (_, i) => prev[i] ?? ''));
  const choosePkg = (x: Package) => {
    setPkgId(x.id);
    const u = Math.min(units, Math.max(1, maxUnits(x)));
    setUnits(u);
    syncNames(sharesFor(x, u));
  };
  const changeUnits = (u: number) => {
    const v = Math.max(1, Math.min(maxUnits(pkg), u));
    setUnits(v);
    syncNames(sharesFor(pkg, v));
  };

  // --- payer defaults (ANGKASA / persona) ---
  const fillPayerFrom = (m?: typeof member) => {
    if (!m) return;
    setPayer((x) => ({ name: x.name || m.name, phone: x.phone || m.phone, email: x.email || m.email, email2: x.email2 || m.email }));
  };

  // --- validation ---
  const namesValid = names.length === shares && names.every((n) => n.trim().length >= 5);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payer.email);
  const emailMatch = payer.email.trim().toLowerCase() === payer.email2.trim().toLowerCase();
  const phoneOk = payer.phone.replace(/\D/g, '').length >= 9;
  const typedAgent = agentInput.trim().toUpperCase();
  const typedAgentObj = typedAgent ? agents.find((a) => a.code === typedAgent) : undefined;
  const typedAgentValid = !typedAgent || agentValidFor(typedAgentObj, p.organiserId);
  const payerValid = payer.name.trim().length >= 3 && phoneOk && emailOk && emailMatch && typedAgentValid && !!cameVia;

  const start = new Date();
  const deadline = instalmentDeadline(p);
  const fits = (m: number) => monthsFit(m, start, p);
  const effMonths = fits(months) ? months : (p.paymentOptions.months.filter(fits).at(-1) ?? 3);
  const schedule = plan === 'instalment' ? buildInstalment(total, effMonths, start, method) : undefined;
  const dueNow = schedule ? schedule.schedule[0].amount : total;

  const idx = (name: string) => steps.indexOf(name);
  const cur = steps[step];
  const next = () => {
    setTouched(true);
    if (cur === 'Pakej' && maxUnits(pkg) < 1) return;
    if (cur === 'Nama peserta' && !namesValid) return;
    if (cur === 'Maklumat pembayar' && !payerValid) return;
    setTouched(false);
    if (cur === 'Pakej') syncNames(shares);
    if (steps[step + 1] === 'Maklumat pembayar') fillPayerFrom(member ?? demoMember);
    setStep(step + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const back = () => {
    setTouched(false);
    if (step === 0) navigate(`/p/${p.slug}`);
    else setStep(step - 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pay = () => {
    const agentCode = lockedAgent?.code ?? (typedAgent && typedAgentValid ? typedAgent : undefined);
    const source: Booking['source'] = agentCode
      ? 'agent_link'
      : isAngkasa && attribution?.koperasiId
        ? 'koperasi_link'
        : attribution?.linkId
          ? 'organiser_link'
          : 'direct';
    const b = createBooking({
      programmeId: p.id,
      packageId: pkg.id,
      units,
      names: names.map((n) => n.trim()),
      payer: { name: payer.name.trim(), phone: payer.phone.trim(), email: payer.email.trim().toLowerCase() },
      memberId: member?.id,
      koperasiId: member?.koperasiId,
      source,
      agentCode,
      linkId: source === 'organiser_link' ? attribution?.linkId : source === 'koperasi_link' ? `lnk_${member?.koperasiId}` : agentCode ? `lnk_${agentCode}_${p.id}` : undefined,
      cameVia,
      marketingConsent: consent,
      plan,
      instalment: schedule,
      meatOption: meat,
      pickupSlot: meat === 'ambil_1_3' ? slot : undefined,
    });
    navigate(`/bayar/${b.ref}`);
  };

  const Summary = (
    <div className="space-y-3 text-sm">
      <div>
        <p className="font-semibold">{p.title}</p>
        <p className="text-ink-3">{org.name}</p>
      </div>
      <div className="space-y-1.5 border-t border-line pt-3">
        <div className="flex justify-between gap-3">
          <span className="text-ink-3">{PKG_LABEL[pkg.type]}</span>
          <span className="tabular">{rm(pkg.price)}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-ink-3">Kuantiti</span>
          <span>
            {units} × ({shares} nama)
          </span>
        </div>
        {meat && (
          <div className="flex justify-between gap-3">
            <span className="text-ink-3">Daging</span>
            <span>{meat === 'ambil_1_3' ? 'Ambil 1/3' : 'Agih semua'}</span>
          </div>
        )}
        {member && (
          <div className="flex justify-between gap-3">
            <span className="text-ink-3">Ahli</span>
            <span className="text-right">{member.name}</span>
          </div>
        )}
        {(lockedAgent || (typedAgent && typedAgentValid)) && (
          <div className="flex justify-between gap-3">
            <span className="text-ink-3">Ejen</span>
            <span>{lockedAgent?.code ?? typedAgent}</span>
          </div>
        )}
      </div>
      <div className="flex items-end justify-between border-t border-line pt-3">
        <span className="font-semibold">Jumlah</span>
        <span className="tabular text-xl font-bold text-brand">{rm(total)}</span>
      </div>
      {plan === 'instalment' && schedule && (
        <p className="rounded-xl bg-info-bg px-3 py-2 text-info">
          Ansuran {effMonths} bulan · {rm(schedule.monthly)}/bulan. Bayaran hari ini {rm(dueNow)}.
        </p>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:py-10">
      <button onClick={back} className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink-2 hover:text-brand">
        <ArrowLeft className="h-4 w-4" /> {step === 0 ? 'Kembali ke program' : 'Kembali'}
      </button>
      <h1 className="text-2xl font-semibold md:text-3xl">Tempah: {p.title}</h1>
      <div className="mt-4">
        <Stepper steps={steps} current={step} onStepClick={(i) => setStep(i)} />
      </div>

      {/* mobile summary */}
      <div className="mt-4 rounded-2xl border border-line bg-white lg:hidden">
        <button className="flex min-h-12 w-full items-center justify-between px-4 text-sm font-semibold" onClick={() => setSummaryOpen(!summaryOpen)} aria-expanded={summaryOpen}>
          <span>Ringkasan tempahan</span>
          <span className="flex items-center gap-2 text-brand">
            {rm(total)} <ChevronDown className={cx('h-4 w-4 transition-transform', summaryOpen && 'rotate-180')} />
          </span>
        </button>
        {summaryOpen && <div className="border-t border-line p-4">{Summary}</div>}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <div className="rounded-[20px] border border-line bg-white p-5 md:p-7">
            {/* ---------------- Pengesahan ahli ---------------- */}
            {cur === 'Pengesahan ahli' && (
              <div>
                <h2 className="mb-4 text-xl font-semibold">Pengesahan ahli koperasi</h2>
                <MemberVerify
                  defaultKoperasiId={attribution?.koperasiId}
                  onVerified={(id) => {
                    setMemberId(id);
                    fillPayerFrom(members.find((m) => m.id === id));
                    setStep(step + 1);
                  }}
                />
              </div>
            )}

            {/* ---------------- Pakej ---------------- */}
            {cur === 'Pakej' && (
              <div>
                <h2 className="text-xl font-semibold">Pilih pakej</h2>
                <div className="mt-4 grid gap-3" role="radiogroup" aria-label="Pakej">
                  {p.packages.map((x) => {
                    const left = Math.max(0, x.quota - (sold.get(x.id) ?? 0));
                    return (
                      <RadioCard
                        key={x.id}
                        name="pkg"
                        checked={pkgId === x.id}
                        onSelect={() => choosePkg(x)}
                        disabled={left < 1}
                        title={PKG_LABEL[x.type]}
                        sub={left < 1 ? 'Kuota penuh' : `Baki ${left} ${x.type === 'bahagian_lembu' ? 'bahagian' : 'ekor'}`}
                        right={<span className="tabular text-lg font-bold text-brand">{rm(x.price)}</span>}
                      />
                    );
                  })}
                </div>
                <div className="mt-6">
                  <p className="text-sm font-semibold">{pkg.type === 'bahagian_lembu' ? 'Bilangan bahagian (1–7)' : pkg.type === 'seekor_lembu' ? 'Bilangan ekor lembu' : 'Bilangan ekor kambing'}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <button className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white hover:bg-soft disabled:opacity-40" onClick={() => changeUnits(units - 1)} disabled={units <= 1} aria-label="Kurangkan">
                      <Minus className="h-5 w-5" />
                    </button>
                    <span className="tabular w-10 text-center text-2xl font-bold" aria-live="polite">{units}</span>
                    <button className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white hover:bg-soft disabled:opacity-40" onClick={() => changeUnits(units + 1)} disabled={units >= maxUnits(pkg)} aria-label="Tambah">
                      <Plus className="h-5 w-5" />
                    </button>
                    <span className="text-sm text-ink-3">= {shares} nama peserta</span>
                  </div>
                  {pkg.type === 'seekor_lembu' && <p className="mt-2 text-sm text-ink-3">Seekor lembu memerlukan 7 nama peserta. Ruangan nama akan disediakan secara automatik.</p>}
                  {pkg.type === 'bahagian_lembu' && units === 7 && <p className="mt-2 text-sm text-ink-3">7 bahagian akan diberikan seekor lembu baharu sepenuhnya.</p>}
                </div>
                {p.meatOption && (
                  <div className="mt-6">
                    <p className="text-sm font-semibold">Pilihan daging</p>
                    <div className="mt-2 grid gap-3 sm:grid-cols-2">
                      <RadioCard name="meat" checked={meat === 'agih_semua'} onSelect={() => setMeat('agih_semua')} title="Agih semua" sub="Semua daging untuk asnaf qariah" />
                      <RadioCard name="meat" checked={meat === 'ambil_1_3'} onSelect={() => setMeat('ambil_1_3')} title="Ambil 1/3" sub="Ambil di masjid pada slot dipilih" />
                    </div>
                    {meat === 'ambil_1_3' && p.pickupSlots && (
                      <Field label="Slot pengambilan daging" htmlFor="slot" className="mt-4">
                        <Select id="slot" value={slot} onChange={(e) => setSlot(e.target.value)}>
                          {p.pickupSlots.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </Select>
                      </Field>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ---------------- Nama peserta ---------------- */}
            {cur === 'Nama peserta' && (
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">Nama peserta</h2>
                    <p className="mt-1 text-sm text-ink-3">Nama akan dilafazkan semasa sembelihan dan dicetak pada sijil.</p>
                  </div>
                  <button onClick={() => setReuseOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                    <History className="h-4 w-4" /> Isi semula nama lama
                  </button>
                </div>
                <Notice tone="info" className="mt-4">
                  Format: <strong>Nama bin/binti Nama Bapa</strong>; tambah <strong>(arwah)</strong> jika telah meninggal dunia.
                </Notice>
                <div className="mt-4 space-y-3">
                  {names.map((n, i) => {
                    const hint = nameHint(n);
                    const invalid = touched && n.trim().length < 5;
                    return (
                      <div key={i}>
                        <label htmlFor={`nm${i}`} className="mb-1 block text-sm font-semibold">
                          Nama peserta {i + 1}
                          {pkg.type === 'seekor_lembu' || shares > 1 ? <span className="font-normal text-ink-3"> · bahagian {i + 1}</span> : null}
                        </label>
                        <Input
                          id={`nm${i}`}
                          value={n}
                          invalid={invalid}
                          placeholder={i === 0 ? 'cth. Ahmad bin Ismail' : 'cth. Hassan bin Ali (arwah)'}
                          onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))}
                          autoCapitalize="words"
                        />
                        {hint && (
                          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-warn">
                            <Sparkles className="h-3.5 w-3.5" /> {hint}
                            <button className="font-semibold underline" onClick={() => setNames(names.map((x, j) => (j === i ? applyNameHint(x) : x)))}>
                              Guna cadangan
                            </button>
                          </p>
                        )}
                        {invalid && <p className="mt-1 text-xs font-semibold text-bad">Sila isi nama penuh.</p>}
                      </div>
                    );
                  })}
                </div>
                <ReuseNamesModal
                  open={reuseOpen}
                  onClose={() => setReuseOpen(false)}
                  defaultEmail={member?.email ?? demoMember?.email ?? ''}
                  onPick={(list) => {
                    setNames(names.map((x, i) => list[i] ?? x));
                    setReuseOpen(false);
                  }}
                />
              </div>
            )}

            {/* ---------------- Pembayar ---------------- */}
            {cur === 'Maklumat pembayar' && (
              <div>
                <h2 className="text-xl font-semibold">Maklumat pembayar</h2>
                <p className="mt-1 text-sm text-ink-3">Resit dan pautan semakan akan dihantar ke e-mel ini.</p>
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <Field label="Nama penuh pembayar" htmlFor="pn" required error={touched && payer.name.trim().length < 3 ? 'Sila isi nama.' : undefined} className="md:col-span-2">
                    <Input id="pn" value={payer.name} onChange={(e) => setPayer({ ...payer, name: e.target.value })} autoComplete="name" />
                  </Field>
                  <Field label="No. telefon" htmlFor="pp" required error={touched && !phoneOk ? 'No. telefon tidak sah.' : undefined}>
                    <Input id="pp" inputMode="tel" value={payer.phone} onChange={(e) => setPayer({ ...payer, phone: e.target.value })} placeholder="012-345 6789" autoComplete="tel" />
                  </Field>
                  <div className="hidden md:block" />
                  <Field label="E-mel" htmlFor="pe" required error={touched && !emailOk ? 'Format e-mel tidak sah.' : undefined}>
                    <Input id="pe" type="email" value={payer.email} onChange={(e) => setPayer({ ...payer, email: e.target.value })} autoComplete="email" />
                  </Field>
                  <Field label="Taip semula e-mel" htmlFor="pe2" required error={(touched || payer.email2.length > 4) && !emailMatch ? 'E-mel tidak sepadan. Sila semak semula.' : undefined}>
                    <Input id="pe2" type="email" value={payer.email2} invalid={payer.email2.length > 4 && !emailMatch} onChange={(e) => setPayer({ ...payer, email2: e.target.value })} onPaste={(e) => e.preventDefault()} autoComplete="off" />
                  </Field>
                  <Field
                    label="Kod ejen"
                    htmlFor="ag"
                    hint={lockedAgent ? `Direkodkan daripada pautan ejen ${lockedAgent.name}.` : 'Pilihan. Isi jika anda dibantu oleh ejen berdaftar.'}
                    error={!typedAgentValid ? 'Kod ejen tidak sah atau tidak aktif untuk penganjur ini.' : undefined}
                  >
                    <div className="relative">
                      <Input id="ag" value={lockedAgent ? lockedAgent.code : agentInput} disabled={!!lockedAgent} onChange={(e) => setAgentInput(e.target.value.toUpperCase())} placeholder="cth. AMIN" className={lockedAgent ? 'pr-10' : ''} />
                      {lockedAgent && <Lock className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-label="Dikunci" />}
                    </div>
                  </Field>
                  <Field label="Anda datang melalui" htmlFor="cv" required error={touched && !cameVia ? 'Sila pilih satu.' : undefined}>
                    <Select id="cv" value={cameVia} onChange={(e) => setCameVia(e.target.value)}>
                      <option value="">Pilih</option>
                      {CAME_VIA.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Checkbox className="mt-5" checked={consent} onChange={setConsent}>
                  Saya bersetuju menerima maklumat program qurban dan kebajikan akan datang melalui e-mel atau WhatsApp. (Pilihan)
                </Checkbox>
              </div>
            )}

            {/* ---------------- Semak & bayar ---------------- */}
            {cur === 'Semak & bayar' && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold">Semak & bayar</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl bg-cream p-4 text-sm">
                    <p className="mb-2 font-semibold">Nama peserta ({names.length})</p>
                    <ol className="list-decimal space-y-0.5 pl-5">
                      {names.map((n, i) => (
                        <li key={i}>{n}</li>
                      ))}
                    </ol>
                    <button className="mt-2 text-xs font-semibold text-brand underline" onClick={() => setStep(idx('Nama peserta'))}>Ubah nama</button>
                  </div>
                  <div className="rounded-2xl bg-cream p-4 text-sm">
                    <p className="mb-2 font-semibold">Pembayar</p>
                    <p>{payer.name}</p>
                    <p className="text-ink-3">{payer.phone}</p>
                    <p className="text-ink-3">{payer.email}</p>
                    <button className="mt-2 text-xs font-semibold text-brand underline" onClick={() => setStep(idx('Maklumat pembayar'))}>Ubah maklumat</button>
                  </div>
                </div>

                {isAngkasa && (
                  <div>
                    <p className="mb-2 font-semibold">Pelan bayaran</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <RadioCard name="plan" checked={plan === 'full'} onSelect={() => setPlan('full')} title="Bayar penuh" sub={rm(total) + ' hari ini'} />
                      <RadioCard name="plan" checked={plan === 'instalment'} onSelect={() => setPlan('instalment')} title="Ansuran bulanan" sub="3, 6 atau 10 bulan" />
                    </div>
                    {plan === 'instalment' && (
                      <div className="mt-4 space-y-4">
                        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Tempoh ansuran">
                          {p.paymentOptions.months.map((m) => {
                            const ok = fits(m);
                            return (
                              <span key={m} className="group relative">
                                <button
                                  role="radio"
                                  aria-checked={effMonths === m}
                                  disabled={!ok}
                                  onClick={() => setMonths(m)}
                                  className={cx(
                                    'min-h-11 rounded-full border px-5 text-sm font-semibold',
                                    effMonths === m ? 'border-brand bg-brand text-white' : 'border-line bg-white hover:bg-soft',
                                    !ok && 'cursor-not-allowed opacity-45 hover:bg-white',
                                  )}
                                  title={!ok ? `Tidak boleh: bayaran terakhir mesti sebelum ${fmtDate(deadline)} (sebelum tarikh sembelihan)` : undefined}
                                >
                                  {m} bulan · {rm(Math.floor((total / m) * 100) / 100)}
                                </button>
                                {!ok && (
                                  <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden w-56 -translate-x-1/2 rounded-xl bg-ink px-3 py-2 text-xs text-white group-hover:block">
                                    Tidak tersedia: bayaran terakhir mesti sebelum {fmtDate(deadline)}, iaitu sebelum tarikh sembelihan.
                                  </span>
                                )}
                              </span>
                            );
                          })}
                        </div>
                        {p.paymentOptions.months.some((m) => !fits(m)) && (
                          <p className="text-xs text-ink-3">Tempoh yang dikelabukan tidak sempat selesai sebelum {fmtDate(deadline)} (7 hari sebelum sembelihan {fmtDate(p.slaughterDates[0])}).</p>
                        )}
                        {schedule && <InstalmentTable items={schedule.schedule} preview />}
                        <div>
                          <p className="mb-2 text-sm font-semibold">Kaedah ansuran</p>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <RadioCard name="method" checked={method === 'DuitNow AutoDebit'} onSelect={() => setMethod('DuitNow AutoDebit')} title="DuitNow AutoDebit" sub="Potongan automatik dari akaun bank" />
                            <RadioCard name="method" checked={method === 'Potongan gaji (BPA)'} onSelect={() => setMethod('Potongan gaji (BPA)')} title="Potongan gaji (BPA)" sub="Tertakluk kepada persetujuan Biro Angkasa" />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="rounded-2xl border border-line p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-3">Penerima rasmi</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{org.name}</p>
                    <VerifiedBadge small />
                  </div>
                  <p className="mt-1 text-sm text-ink-2">No. pendaftaran: {org.regNo}</p>
                  {org.licenceNo && <p className="text-sm text-ink-2">Lesen kutipan: {org.licenceNo}</p>}
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-3">
                    <ShieldCheck className="h-4 w-4 text-brand" /> Bayaran diproses oleh halaman bayaran rasmi platform dan dikreditkan kepada penganjur ini.
                  </p>
                </div>

                <Checkbox checked={wakalah} onChange={setWakalah}>
                  <strong>Akad wakalah:</strong> Saya mewakilkan <strong>{org.name}</strong> untuk melaksanakan qurban ini bagi pihak nama-nama di atas.
                </Checkbox>
                {touched && !wakalah && <p className="-mt-4 text-xs font-semibold text-bad">Sila tandakan persetujuan wakalah untuk meneruskan.</p>}
                <AntiScamNotice compact />
              </div>
            )}

            {/* nav */}
            {cur !== 'Pengesahan ahli' && (
              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-between">
                <Button variant="ghost" onClick={back}>
                  <ArrowLeft className="h-4 w-4" /> Kembali
                </Button>
                {cur === 'Semak & bayar' ? (
                  <Button
                    size="lg"
                    onClick={() => {
                      setTouched(true);
                      if (wakalah) pay();
                    }}
                  >
                    Bayar sekarang · {rm(dueNow)}
                  </Button>
                ) : (
                  <Button size="lg" onClick={next}>
                    Teruskan <ArrowRight className="h-5 w-5" />
                  </Button>
                )}
              </div>
            )}
          </div>
          {cur === 'Nama peserta' && touched && !namesValid && <p className="mt-3 text-sm font-semibold text-bad">Sila lengkapkan semua nama peserta.</p>}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-[20px] border border-line bg-white p-5">
              <p className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-3">Ringkasan tempahan</p>
              {Summary}
            </div>
            {lockedAgent && (
              <p className="flex items-center gap-2 rounded-2xl bg-ok-bg px-4 py-3 text-sm font-semibold text-ok">
                <UserCheck className="h-4 w-4" /> Dirujuk oleh ejen {lockedAgent.code}
              </p>
            )}
            {isAngkasa && attribution?.koperasiId && (
              <p className="rounded-2xl bg-[#FBF3E1] px-4 py-3 text-sm font-semibold text-warn">Melalui pautan {koperasi.find((k) => k.id === attribution.koperasiId)?.shortName}</p>
            )}
          </div>
        </aside>
      </div>
      <p className="mt-6 text-center text-xs text-ink-3">
        Perlu bantuan? <Link to="/soalan-lazim" className="font-semibold text-brand underline">Soalan lazim</Link>
      </p>
    </div>
  );
}

function ReuseNamesModal({ open, onClose, onPick, defaultEmail }: { open: boolean; onClose: () => void; onPick: (names: string[]) => void; defaultEmail: string }) {
  const bookings = useStore((s) => s.bookings);
  const [email, setEmail] = useState(defaultEmail);
  const [phase, setPhase] = useState<'email' | 'otp' | 'list'>('email');
  const [otp, setOtp] = useState('');
  const [err, setErr] = useState('');
  const found = bookings.filter((b) => b.payer.email.toLowerCase() === email.trim().toLowerCase());
  const uniqueNames = [...new Set(found.flatMap((b) => b.names))];
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <Modal open={open} onClose={onClose} title="Isi semula nama lama">
      {phase === 'email' && (
        <div className="space-y-4">
          <p className="text-sm text-ink-3">Kami akan hantar kod OTP ke e-mel yang anda gunakan untuk tempahan sebelum ini.</p>
          <Field label="E-mel" htmlFor="re" hint="Demo: cuba siti.aminah@contoh.my">
            <Input id="re" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button block disabled={!email.includes('@')} onClick={() => setPhase('otp')}>
            Hantar kod OTP
          </Button>
        </div>
      )}
      {phase === 'otp' && (
        <div className="space-y-4 text-center">
          <p className="text-sm text-ink-3">Kod dihantar ke {maskEmail(email)}</p>
          <OtpInput value={otp} onChange={(v) => { setOtp(v); setErr(''); }} invalid={!!err} autoFocus />
          {err && <p className="text-sm font-semibold text-bad">{err}</p>}
          <p className="text-xs text-ink-3">Demo: kod OTP ialah {DEMO_OTP}</p>
          <Button block disabled={otp.length < 6} onClick={() => (otp === DEMO_OTP ? setPhase('list') : setErr('Kod OTP tidak tepat.'))}>
            Sahkan
          </Button>
        </div>
      )}
      {phase === 'list' && (
        <div className="space-y-4">
          {uniqueNames.length ? (
            <>
              <p className="text-sm text-ink-3">Pilih nama untuk diisi semula (mengikut susunan dipilih).</p>
              <div className="space-y-2">
                {uniqueNames.map((n) => (
                  <Checkbox key={n} checked={picked.includes(n)} onChange={(v) => setPicked(v ? [...picked, n] : picked.filter((x) => x !== n))}>
                    {n}
                  </Checkbox>
                ))}
              </div>
              <Button block disabled={!picked.length} onClick={() => onPick(picked)}>
                Isi {picked.length} nama
              </Button>
            </>
          ) : (
            <EmptyState title="Tiada tempahan lama" sub="Tiada tempahan dijumpai untuk e-mel ini." />
          )}
        </div>
      )}
    </Modal>
  );
}
