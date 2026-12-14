import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Check, Award, CalendarDays, ClipboardList, Clock, FileText, Link2, Lock, MapPin, PlayCircle, Truck, UserCheck } from 'lucide-react';
import { useStore } from '@/store/store';
import { programmeFill, soldByPackage } from '@/store/selectors';
import { AntiScamNotice, Badge, Button, Collapse, EmptyState, ImagePlaceholder, LinkButton, Notice, Progress, VerifiedBadge } from '@/components/ui';
import { FAQ, OrganiserBlock, streamTone } from './shared';
import { PKG_LABEL, STREAM_LONG } from '@/lib/labels';
import { rm, num } from '@/lib/money';
import { fmtDate, fmtDateLong } from '@/lib/dates';
import { isListed } from '@/lib/booking';
import { HIJRI_LABEL } from '@/brand';

export function useAgentFromParam(organiserId?: string) {
  const [params] = useSearchParams();
  const ref = params.get('ref')?.toUpperCase();
  const lnk = params.get('l');
  const agents = useStore((s) => s.agents);
  const setAttribution = useStore((s) => s.setAttribution);
  const trackClick = useStore((s) => s.trackClick);
  const done = useRef<string>('');
  const agent = ref ? agents.find((a) => a.code === ref) : undefined;
  const valid =
    !!agent &&
    agent.status === 'active' &&
    (agent.platformLevel || agent.organiserLinks.some((l) => l.organiserId === organiserId && l.status === 'approved'));
  useEffect(() => {
    const key = `${ref}|${lnk}|${organiserId}`;
    if (done.current === key) return;
    done.current = key;
    if (ref) {
      if (valid) setAttribution({ agentCode: ref, linkId: undefined, koperasiId: undefined });
      else setAttribution({ agentCode: undefined });
      const id = `lnk_${ref}_`;
      const l = useStore.getState().shareLinks.find((x) => x.id.startsWith(id) && x.path.includes(window.location.pathname));
      if (l) trackClick(l.id);
    }
    if (lnk) {
      trackClick(lnk);
      setAttribution({ linkId: lnk, agentCode: ref && valid ? ref : undefined });
    }
  }, [ref, lnk, valid, organiserId, setAttribution, trackClick]);
  return { ref, agent, valid };
}

export default function ProgrammePage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const p = useStore((s) => s.programmes.find((x) => x.slug === slug));
  const org = useStore((s) => s.organisers.find((o) => o.id === p?.organiserId));
  const bookings = useStore((s) => s.bookings);
  const attribution = useStore((s) => s.attribution);
  const persona = useStore((s) => s.persona);
  const { ref, agent, valid } = useAgentFromParam(p?.organiserId);
  const [video, setVideo] = useState(false);

  if (!p || !org) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState title="Program tidak dijumpai" sub="Pautan mungkin salah atau program telah ditutup." action={<LinkButton to="/program">Lihat semua program</LinkButton>} />
      </div>
    );
  }
  const listed = isListed(p, org);
  const preview = !listed && (persona.key === 'admin' || (persona.key === 'organiser' && persona.organiserId === org.id));
  if (!listed && !preview) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState icon={<Clock className="h-6 w-6" />} title="Program ini belum dibuka" sub="Program akan dipaparkan selepas penganjur dan program diluluskan oleh platform." action={<LinkButton to="/program">Lihat program lain</LinkButton>} />
      </div>
    );
  }

  const fill = programmeFill(p, bookings);
  const sold = soldByPackage(bookings, p.id);
  const members = p.audience === 'members_only';
  const agentCode = valid ? ref : attribution?.agentCode;
  const bookHref = `/tempah/${p.slug}`;

  return (
    <div className="pb-28 md:pb-0">
      {preview && (
        <div className="bg-warn-bg px-4 py-2 text-center text-sm font-semibold text-warn">
          Pratonton — program ini belum disiarkan (status: {p.status}). Hanya anda boleh melihatnya.
        </div>
      )}
      <div className="mx-auto max-w-6xl px-4 pt-6">
        <nav className="mb-4 text-sm text-ink-3" aria-label="Breadcrumb">
          <Link to="/program" className="hover:text-brand hover:underline">Program</Link> <span aria-hidden>/</span> <span className="text-ink">{p.title}</span>
        </nav>

        {ref && valid && agent && (
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-ok-bg px-3 py-1.5 text-sm font-semibold text-ok">
            <UserCheck className="h-4 w-4" /> Anda dirujuk oleh ejen {agent.code}
          </div>
        )}
        {ref && !valid && (
          <Notice tone="bad" title="Ejen ini tidak lagi aktif" className="mb-4">
            Kod ejen <strong>{ref}</strong> tidak sah atau telah digantung. Tempahan anda tidak akan dikreditkan kepada ejen ini. Jangan buat sebarang bayaran kepada individu tersebut.{' '}
            <Link to="/semak-ejen" className="font-semibold underline">Semak ejen</Link>
          </Notice>
        )}

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="min-w-0">
            <div className="relative">
              <ImagePlaceholder label={p.coverLabel} className="aspect-[16/8]" tone={p.stream === 'angkasa' ? 'gold' : 'green'} />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <Badge tone={streamTone(p.stream)}>{STREAM_LONG[p.stream]}</Badge>
                {members && <Badge tone="brand"><Lock className="h-3 w-3" /> Ahli sahaja</Badge>}
              </div>
            </div>
            <div className="mt-6">
              <p className="text-sm font-semibold text-gold">{HIJRI_LABEL}</p>
              <h1 className="mt-1 text-3xl font-semibold leading-tight md:text-[40px]">{p.title}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-2">
                <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-brand" /> {p.locationLabel}</span>
                <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-brand" /> Sembelihan {fmtDate(p.slaughterDates[0])}{p.slaughterDates.length > 1 ? ` – ${fmtDate(p.slaughterDates.at(-1))}` : ''}</span>
                <VerifiedBadge />
              </div>
            </div>

            {members && (
              <Notice tone="warn" title="Untuk ahli koperasi berdaftar sahaja" className="mt-6">
                Program ini hanya untuk ahli koperasi di bawah ANGKASA. Anda perlu mengesahkan keahlian (No. KP atau No. ahli + OTP e-mel) sebelum menempah. Bayaran penuh atau ansuran 3, 6 atau 10 bulan.
              </Notice>
            )}

            <section className="mt-8">
              <h2 className="text-xl font-semibold">Tentang program</h2>
              <p className="mt-2 leading-relaxed text-ink-2">{p.description}</p>
              <div className="mt-4 rounded-2xl bg-soft p-4">
                <p className="flex items-center gap-2 font-semibold"><Truck className="h-5 w-5 text-brand" /> Pelan agihan</p>
                <p className="mt-1 text-sm text-ink-2">{p.distributionPlan}</p>
              </div>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold">Pakej</h2>
              <div className="mt-3 grid gap-3">
                {p.packages.map((pkg) => {
                  const s = sold.get(pkg.id) ?? 0;
                  const left = Math.max(0, pkg.quota - s);
                  return (
                    <div key={pkg.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
                      <div>
                        <p className="font-semibold">{PKG_LABEL[pkg.type]}</p>
                        <p className="text-sm text-ink-3">
                          Baki {num(left)} {pkg.type === 'bahagian_lembu' ? 'bahagian' : 'ekor'} daripada {num(pkg.quota)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="tabular text-xl font-bold text-brand">{rm(pkg.price)}</p>
                        <p className="text-xs text-ink-3">{pkg.type === 'seekor_lembu' ? '7 nama peserta' : pkg.type === 'bahagian_lembu' ? 'setiap nama' : '1 nama'}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold">Apa yang anda terima</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: <PlayCircle className="h-5 w-5" />, t: 'Video mengikut tag', d: 'Video sembelihan haiwan anda, dikenal pasti melalui nombor tag.' },
                  { icon: <ClipboardList className="h-5 w-5" />, t: 'Laporan agihan', d: 'Lokasi, tarikh, anggaran keluarga dan foto agihan.' },
                  { icon: <Award className="h-5 w-5" />, t: 'Sijil digital', d: 'Sijil qurban untuk setiap nama peserta, boleh dicetak.' },
                  { icon: <Link2 className="h-5 w-5" />, t: 'Pautan semakan', d: 'Semak status pada bila-bila masa tanpa log masuk.' },
                ].map((x) => (
                  <div key={x.t} className="flex gap-3 rounded-2xl border border-line bg-white p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ok-bg text-brand">{x.icon}</span>
                    <div>
                      <p className="font-semibold">{x.t}</p>
                      <p className="text-sm text-ink-3">{x.d}</p>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => setVideo(!video)} className="mt-3 text-sm font-semibold text-brand hover:underline">
                {video ? 'Sembunyikan contoh' : 'Lihat contoh video & laporan'}
              </button>
              {video && (
                <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
                  <ImagePlaceholder label="Video sembelihan · L-012" className="col-span-2 aspect-video" icon={<PlayCircle className="h-8 w-8" />} />
                  <ImagePlaceholder label="Foto agihan" className="aspect-video md:aspect-auto" tone="cream" />
                  <ImagePlaceholder label="Foto tag haiwan" className="aspect-video md:aspect-auto" tone="cream" />
                </div>
              )}
            </section>

            {p.stream === 'komuniti' && (
              <section className="mt-8 rounded-[18px] border border-line bg-white p-5">
                <h2 className="text-xl font-semibold">Pilihan daging & pengambilan</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-soft p-4">
                    <p className="font-semibold">Agih semua</p>
                    <p className="text-sm text-ink-3">Semua daging diagihkan kepada asnaf qariah.</p>
                  </div>
                  <div className="rounded-2xl bg-soft p-4">
                    <p className="font-semibold">Ambil 1/3</p>
                    <p className="text-sm text-ink-3">Anda ambil 1/3 bahagian, selebihnya diagihkan.</p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-ink-2"><strong>Waktu sembelihan:</strong> {fmtDateLong(p.slaughterDates[0])}, {p.slaughterTime}</p>
                <p className="mt-1 text-sm text-ink-2"><strong>Pengambilan:</strong> {p.pickupInfo}</p>
                {p.pickupSlots && <p className="mt-1 text-sm text-ink-2"><strong>Slot:</strong> {p.pickupSlots.join(' · ')}</p>}
              </section>
            )}

            <section className="mt-8">
              <h2 className="text-xl font-semibold">Soalan lazim</h2>
              <div className="mt-3 rounded-[18px] border border-line bg-white px-5">
                {FAQ.slice(0, 4).map((f) => (
                  <Collapse key={f.q} title={f.q}>{f.a}</Collapse>
                ))}
              </div>
            </section>
            <AntiScamNotice className="mt-8" />
          </div>

          {/* Sticky book panel */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-[20px] border border-line bg-white p-5 shadow-[0_10px_40px_-20px_rgba(31,81,53,0.35)]">
              <p className="text-sm text-ink-3">Harga dari</p>
              <p className="tabular text-3xl font-bold text-brand">{rm(Math.min(...p.packages.map((x) => x.price)))}</p>
              <div className="mt-4">
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-semibold">{fill.pct}% kuota diisi</span>
                  <span className="text-ink-3">{num(fill.sold)} / {num(fill.quota)} bahagian</span>
                </div>
                <Progress value={fill.pct} />
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-3"><Clock className="h-4 w-4" /> Tempahan ditutup {fmtDate(p.closeDate)}</p>
              {agentCode && valid && (
                <p className="mt-3 rounded-xl bg-ok-bg px-3 py-2 text-sm font-medium text-ok">Kod ejen {agentCode} akan direkodkan</p>
              )}
              <Button size="lg" block className="mt-4" onClick={() => navigate(bookHref)}>
                {members ? 'Sahkan keahlian & tempah' : 'Tempah sekarang'} <ArrowRight className="h-5 w-5" />
              </Button>
              <p className="mt-3 flex items-start gap-2 text-xs text-ink-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-bad" /> Bayar hanya melalui halaman bayaran rasmi. Penerima: {org.name}.
              </p>
            </div>
            <OrganiserBlock org={org} />
            <div className="rounded-[18px] border border-line bg-white p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold"><FileText className="h-4 w-4 text-brand" /> Dokumen disahkan platform</p>
              <ul className="mt-2 space-y-1 text-ink-2">
                {org.documents.filter((d) => d.status === 'disahkan').map((d) => (
                  <li key={d.id} className="flex items-center gap-2"><Check className="h-4 w-4 text-brand" /> {d.name}</li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile sticky bar */}
      <div className="no-print fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-white px-4 py-3 lg:hidden" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-ink-3">Dari</p>
          <p className="tabular font-bold text-brand">{rm(Math.min(...p.packages.map((x) => x.price)))}</p>
        </div>
        <Button onClick={() => navigate(bookHref)}>{members ? 'Sahkan & tempah' : 'Tempah'}</Button>
      </div>
    </div>
  );
}
