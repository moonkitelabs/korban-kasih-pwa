import { Link, useNavigate, useParams } from 'react-router-dom';
import { Award, Beef, CalendarDays, Clock, Download, FileText, Home, MapPin, MessageCircle, PlayCircle, ShieldX, Truck, Users } from 'lucide-react';
import { useStore } from '@/store/store';
import { Badge, Button, Card, EmptyState, ImagePlaceholder, LinkButton, Notice, StatusChip, VerifiedBadge } from '@/components/ui';
import { Timeline, type TimelineItem } from '@/components/widgets';
import { InstalmentTable } from '@/components/InstalmentTable';
import { parseRefToken } from '@/lib/ids';
import { effectiveStatus, isConfirmed, nextDue, paidAmount } from '@/lib/booking';
import { fmtDate, fmtDateLong, fmtDateTime } from '@/lib/dates';
import { rm, num } from '@/lib/money';
import { PKG_LABEL } from '@/lib/labels';
import { openWhatsApp, publicUrl } from '@/lib/share';
import { HIJRI_LABEL } from '@/brand';

export default function Tracking() {
  const { refToken = '' } = useParams();
  const parsed = parseRefToken(refToken);
  const b = useStore((s) => (parsed ? s.bookings.find((x) => x.ref === parsed.ref && x.token === parsed.token) : undefined));
  const p = useStore((s) => s.programmes.find((x) => x.id === b?.programmeId));
  const org = useStore((s) => s.organisers.find((o) => o.id === p?.organiserId));
  const animals = useStore((s) => s.animals);
  const reports = useStore((s) => s.reports);
  const navigate = useNavigate();

  if (!b || !p || !org) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          icon={<ShieldX className="h-6 w-6" />}
          title="Pautan tidak sah"
          sub="Pautan semakan ini tidak sah atau telah diubah. Sila gunakan pautan penuh dalam e-mel resit anda, atau semak semua tempahan melalui Tempahan saya."
          action={<LinkButton to="/saya">Tempahan saya</LinkButton>}
        />
      </div>
    );
  }

  const st = effectiveStatus(b);
  const pkg = p.packages.find((x) => x.id === b.packageId)!;
  const tags = [...new Set(b.allocations.map((a) => a.tag))];
  const myAnimals = tags.map((t) => animals.find((a) => a.tag === t)!).filter(Boolean);
  const fill = (tag: string) => useStore.getState().bookings.reduce((n, x) => n + x.allocations.filter((a) => a.tag === tag).length, 0);
  const slaughtered = myAnimals.filter((a) => a.status === 'disembelih' || a.status === 'diagihkan');
  const distributed = myAnimals.filter((a) => a.status === 'diagihkan');
  const myReports = reports.filter((r) => r.programmeId === p.id && !r.queued && r.animalTags.some((t) => tags.includes(t)));
  const media = myAnimals.flatMap((a) => a.media.filter((m) => m.uploaded).map((m) => ({ ...m, tag: a.tag })));
  const videos = media.filter((m) => m.kind === 'video');
  const photos = media.filter((m) => m.kind === 'photo');
  const domestic = p.stream !== 'luar_negara';
  const confirmed = isConfirmed(b);
  const certReady = slaughtered.length > 0 && slaughtered.length === myAnimals.length;
  const path = `/t/${refToken}`;

  const items: TimelineItem[] = [
    {
      title: confirmed ? (b.plan === 'instalment' && st !== 'dibayar' ? 'Ansuran pertama diterima' : 'Dibayar') : st === 'tamat_tempoh' ? 'Pautan bayaran tamat tempoh' : st === 'dipulangkan' ? 'Bayaran dipulangkan' : 'Menunggu bayaran',
      sub: confirmed ? `${rm(paidAmount(b))} diterima daripada ${rm(b.total)}` : st === 'menunggu_bayaran' ? `Sila lengkapkan bayaran sebelum ${fmtDateTime(b.expiresAt)}` : undefined,
      when: b.paidAt ? fmtDateTime(b.paidAt) : undefined,
      state: confirmed ? 'done' : 'current',
      children:
        st === 'menunggu_bayaran' ? (
          <LinkButton to={`/bayar/${b.ref}`} size="sm">Bayar sekarang</LinkButton>
        ) : undefined,
    },
    {
      title: 'Diagih ke haiwan',
      sub: tags.length ? undefined : 'Nama anda akan diagih ke haiwan sebaik bayaran diterima.',
      state: tags.length ? 'done' : 'todo',
      children: tags.length ? (
        <div className="flex flex-wrap gap-2">
          {myAnimals.map((a) => (
            <span key={a.tag} className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1.5 text-sm font-semibold">
              <Beef className="h-4 w-4 text-brand" /> {a.type === 'kambing' ? 'Kambing' : 'Lembu'} {a.tag} · {a.capacity === 1 ? 'seekor' : `${fill(a.tag)}/7 ${fill(a.tag) >= 7 ? 'penuh' : 'diisi'}`}
            </span>
          ))}
        </div>
      ) : undefined,
    },
    {
      title: 'Disembelih',
      sub: slaughtered.length ? `Disembelih oleh pelaksana pada ${fmtDateTime(slaughtered[0].slaughteredAt)}` : `Dijadualkan ${fmtDateLong(p.slaughterDates[0])}${p.slaughterTime ? ', ' + p.slaughterTime : ''}`,
      state: slaughtered.length ? 'done' : tags.length ? 'current' : 'todo',
      children: slaughtered.length ? (
        <div className="grid grid-cols-3 gap-2">
          {videos.length ? (
            videos.slice(0, 1).map((v) => <ImagePlaceholder key={v.id} label={`Video sembelihan · ${v.tag}`} className="col-span-3 aspect-video" icon={<PlayCircle className="h-10 w-10" />} />)
          ) : (
            <ImagePlaceholder label="Video sedang dimuat naik" className="col-span-3 aspect-video" tone="cream" icon={<Clock className="h-8 w-8" />} />
          )}
          {(photos.length ? photos.slice(0, 3) : []).map((ph) => (
            <ImagePlaceholder key={ph.id} label={ph.label} className="aspect-square" tone="cream" />
          ))}
        </div>
      ) : undefined,
    },
    {
      title: 'Diagihkan',
      sub: distributed.length ? 'Daging telah diagihkan kepada penerima.' : 'Laporan agihan akan dipaparkan di sini.',
      state: distributed.length ? 'done' : slaughtered.length ? 'current' : 'todo',
      children: myReports.length ? (
        <div className="space-y-3">
          {myReports.map((r) => (
            <div key={r.id} className="rounded-2xl border border-line bg-white p-4">
              <p className="flex items-center gap-2 font-semibold"><Truck className="h-4 w-4 text-brand" /> {r.location}</p>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-xl bg-cream p-2"><p className="font-bold">{fmtDate(r.date)}</p><p className="text-xs text-ink-3">tarikh</p></div>
                <div className="rounded-xl bg-cream p-2"><p className="font-bold">{num(r.families)}</p><p className="text-xs text-ink-3">keluarga (anggaran)</p></div>
                <div className="rounded-xl bg-cream p-2"><p className="font-bold">{num(r.packs)}</p><p className="text-xs text-ink-3">pek daging</p></div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {Array.from({ length: Math.min(3, r.photos) }).map((_, i) => (
                  <ImagePlaceholder key={i} label={`Foto agihan ${i + 1}`} className="aspect-[4/3]" tone="cream" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : undefined,
    },
  ];

  const waText = `Status qurban ${b.ref} (${p.title}): ${publicUrl(path)}`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="rounded-[24px] bg-brand p-5 text-white md:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-white/70">Semakan tempahan · {HIJRI_LABEL}</p>
            <h1 className="mt-1 font-mono text-3xl font-bold tracking-wide text-white">{b.ref}</h1>
            <p className="mt-1 font-semibold">{p.title}</p>
            <p className="text-sm text-white/75">{org.name}</p>
          </div>
          <StatusChip status={st} className="bg-white" />
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1"><MapPin className="h-4 w-4" /> {p.locationLabel}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1"><CalendarDays className="h-4 w-4" /> {fmtDate(p.slaughterDates[0])}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">{PKG_LABEL[pkg.type]} × {b.units}</span>
        </div>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-[1fr_280px]">
        <div className="space-y-5">
          <Card>
            <h2 className="mb-5 text-lg font-semibold">Perjalanan qurban anda</h2>
            <Timeline items={items} />
          </Card>

          {b.plan === 'instalment' && b.instalment && (
            <Card>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">Jadual ansuran</h2>
                <Badge tone="info">{b.instalment.method}</Badge>
              </div>
              {st === 'tertunggak' && <Notice tone="bad" className="mb-3" title="Ansuran tertunggak">Sila jelaskan ansuran tertunggak. Qurban hanya dilaksanakan selepas bayaran penuh diterima sebelum tarikh akhir.</Notice>}
              <InstalmentTable items={b.instalment.schedule} onPay={(no) => navigate(`/bayar/${b.ref}?ansuran=${no}`)} />
              {nextDue(b) && <p className="mt-3 text-sm text-ink-3">Ansuran seterusnya: <strong className="text-ink">{rm(nextDue(b)!.amount)}</strong> pada {fmtDate(nextDue(b)!.due)}. Bayaran akhir sebelum {fmtDate(b.instalment.finalDue)}.</p>}
            </Card>
          )}

          {domestic && (
            <Card>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Home className="h-5 w-5 text-brand" /> Maklumat sembelihan</h2>
              <dl className="space-y-2 text-sm">
                <div><dt className="text-ink-3">Tempat</dt><dd className="font-medium">{p.locationLabel}</dd></div>
                <div><dt className="text-ink-3">Masa</dt><dd className="font-medium">{fmtDateLong(p.slaughterDates[0])}, {p.slaughterTime}</dd></div>
                {b.meatOption && <div><dt className="text-ink-3">Pilihan daging</dt><dd className="font-medium">{b.meatOption === 'ambil_1_3' ? 'Ambil 1/3' : 'Agih semua kepada asnaf'}</dd></div>}
                {b.meatOption === 'ambil_1_3' && (
                  <div className="rounded-xl bg-[#FBF3E1] p-3">
                    <dt className="font-semibold text-warn">Slot pengambilan daging</dt>
                    <dd className="font-bold">{b.pickupSlot ?? p.pickupSlots?.[0]}</dd>
                    <dd className="mt-1 text-ink-2">{p.pickupInfo}</dd>
                  </div>
                )}
              </dl>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-semibold"><Users className="h-5 w-5 text-brand" /> Nama peserta</h2>
            <ol className="space-y-2 text-sm">
              {b.names.map((n, i) => {
                const a = b.allocations[i];
                return (
                  <li key={i} className="rounded-xl bg-cream px-3 py-2">
                    <p className="font-medium">{i + 1}. {n}</p>
                    {a && <p className="text-xs text-ink-3">{a.tag} · bahagian {a.shareNo}</p>}
                  </li>
                );
              })}
            </ol>
          </Card>
          <Card className={certReady ? 'border-gold' : ''}>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FBF3E1] text-warn"><Award className="h-6 w-6" /></div>
              <div>
                <p className="font-semibold">Sijil qurban</p>
                <p className="text-xs text-ink-3">{certReady ? 'Sedia untuk dimuat turun' : 'Tersedia selepas sembelihan'}</p>
              </div>
            </div>
            <div className="mt-3 space-y-2">
              {b.names.map((n, i) => (
                <Link
                  key={i}
                  to={certReady ? `/sijil/${b.ref}/${i + 1}?t=${b.token}` : '#'}
                  aria-disabled={!certReady}
                  onClick={(e) => !certReady && e.preventDefault()}
                  className={certReady ? 'flex min-h-10 items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold hover:bg-soft' : 'flex min-h-10 cursor-not-allowed items-center gap-2 rounded-xl border border-line px-3 text-sm text-ink-3 opacity-60'}
                >
                  <Download className="h-4 w-4 shrink-0" /> <span className="truncate">Muat turun sijil (PDF) · {n.split(' ')[0]}</span>
                </Link>
              ))}
            </div>
          </Card>
          <Button block variant="outline" onClick={() => openWhatsApp(waText)}>
            <MessageCircle className="h-4 w-4" /> Kongsi ke WhatsApp
          </Button>
          <Card className="text-sm">
            <p className="flex items-center gap-2 font-semibold"><FileText className="h-4 w-4 text-brand" /> Penganjur</p>
            <p className="mt-1">{org.name}</p>
            <p className="text-xs text-ink-3">No. pendaftaran {org.regNo}</p>
            {org.licenceNo && <p className="text-xs text-ink-3">Lesen kutipan {org.licenceNo}</p>}
            <div className="mt-2"><VerifiedBadge small /></div>
          </Card>
        </div>
      </div>
    </div>
  );
}
