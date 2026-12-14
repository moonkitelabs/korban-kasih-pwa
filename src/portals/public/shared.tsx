import { Link } from 'react-router-dom';
import { BadgeCheck, CalendarDays, MapPin, Users } from 'lucide-react';
import type { Organiser, Programme } from '@/data/types';
import { useStore } from '@/store/store';
import { minPrice, programmeFill } from '@/store/selectors';
import { Badge, cx, ImagePlaceholder, Progress, VerifiedBadge } from '@/components/ui';
import { ORG_TYPE_LABEL, STREAM_LABEL } from '@/lib/labels';
import { rm } from '@/lib/money';
import { fmtDate } from '@/lib/dates';

export const FAQ: { q: string; a: string }[] = [
  { q: 'Bagaimana saya tahu qurban saya benar-benar dilaksanakan?', a: 'Setiap tempahan mendapat pautan semakan peribadi. Anda boleh lihat tag haiwan, video sembelihan mengikut tag, foto, laporan agihan dan sijil digital apabila status dikemas kini oleh pelaksana.' },
  { q: 'Adakah saya membayar kepada platform atau penganjur?', a: 'Bayaran dibuat melalui halaman bayaran rasmi platform dan dikreditkan kepada penganjur yang anda pilih (selepas yuran platform). Nama penerima rasmi, nombor pendaftaran dan lesen kutipan dipaparkan sebelum anda membayar.' },
  { q: 'Bolehkah ejen mengutip wang tunai daripada saya?', a: 'Tidak. Ejen hanya boleh berkongsi pautan atau menjana pautan bayaran rasmi. Jangan sekali-kali membayar ke akaun peribadi ejen. Semak status ejen di halaman Semak ejen.' },
  { q: 'Bagaimana jika nama peserta tersilap eja?', a: 'Anda boleh hubungi penganjur melalui WhatsApp sebelum tarikh lafaz untuk membetulkan nama. Senarai lafaz dicetak oleh penganjur beberapa hari sebelum sembelihan.' },
  { q: 'Bolehkah saya qurban untuk ahli keluarga yang telah meninggal dunia?', a: 'Boleh. Tambah "(arwah)" selepas nama, contohnya "Hassan bin Ali (arwah)". Rujuk pandangan mufti negeri anda untuk perincian hukum.' },
  { q: 'Siapa yang boleh menyertai program ANGKASA?', a: 'Hanya ahli koperasi berdaftar di bawah ANGKASA. Keahlian disahkan melalui No. KP atau No. ahli, dan kod OTP ke e-mel berdaftar. Ahli boleh bayar penuh atau secara ansuran.' },
  { q: 'Apa yang berlaku jika bayaran gagal?', a: 'Tiada wang ditolak jika bayaran gagal. Anda boleh cuba semula dengan kaedah lain. Jika status tertunda, jangan bayar dua kali; status akan dikemas kini secara automatik dalam 48 jam.' },
];

export function streamTone(s: Programme['stream']) {
  return s === 'luar_negara' ? 'info' : s === 'angkasa' ? 'gold' : 'ok';
}

export function ProgrammeCard({ p, distance }: { p: Programme; distance?: number }) {
  const org = useStore((s) => s.organisers.find((o) => o.id === p.organiserId));
  const bookings = useStore((s) => s.bookings);
  const fill = programmeFill(p, bookings);
  return (
    <Link
      to={`/p/${p.slug}`}
      className="group flex flex-col overflow-hidden rounded-[20px] border border-line bg-white transition-shadow hover:shadow-[0_8px_30px_-12px_rgba(31,81,53,0.35)] focus-visible:shadow-lg"
    >
      <div className="relative">
        <ImagePlaceholder label={p.coverLabel} className="aspect-[16/9] rounded-none" tone={p.stream === 'angkasa' ? 'gold' : 'green'} />
        <div className="absolute left-3 top-3 flex gap-1.5">
          <Badge tone={streamTone(p.stream)} className="shadow-sm">
            {STREAM_LABEL[p.stream]}
          </Badge>
          {p.audience === 'members_only' && <Badge tone="brand">Ahli sahaja</Badge>}
        </div>
        {distance !== undefined && (
          <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-brand shadow-sm">{distance.toFixed(1)} km dari anda</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-3">
          <span className="truncate">{org?.name}</span>
          <BadgeCheck className="h-4 w-4 shrink-0 text-brand" aria-label="Penganjur disahkan" />
        </div>
        <h3 className="mt-1 text-lg font-semibold leading-snug group-hover:text-brand">{p.title}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-3">
          <MapPin className="h-4 w-4 shrink-0" /> <span className="truncate">{p.locationLabel}</span>
        </p>
        <div className="mt-auto pt-4">
          <div className="mb-1.5 flex justify-between text-xs font-medium text-ink-3">
            <span>{fill.pct}% kuota diisi</span>
            <span className="flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" /> Tutup {fmtDate(p.closeDate)}
            </span>
          </div>
          <Progress value={fill.pct} tone={fill.pct > 80 ? 'gold' : 'brand'} />
          <div className="mt-3 flex items-end justify-between">
            <div>
              <p className="text-xs text-ink-3">Harga dari</p>
              <p className="tabular text-xl font-bold text-brand">{rm(minPrice(p))}</p>
            </div>
            <span className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white group-hover:bg-brand-hover">Lihat program</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function OrganiserBlock({ org, className }: { org: Organiser; className?: string }) {
  return (
    <div className={cx('rounded-[18px] border border-line bg-white p-4', className)}>
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-soft font-display text-lg font-bold text-brand" aria-hidden>
          {org.shortName
            .split(' ')
            .map((w) => w[0])
            .slice(0, 2)
            .join('')}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">{ORG_TYPE_LABEL[org.type]}</p>
          <Link to={`/o/${org.slug}`} className="font-semibold leading-snug hover:text-brand hover:underline">
            {org.name}
          </Link>
          <div className="mt-1.5">{org.status === 'approved' && <VerifiedBadge small />}</div>
        </div>
      </div>
      <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-ink-3">No. pendaftaran</dt>
          <dd className="text-right font-medium">{org.regNo}</dd>
        </div>
        {org.licenceNo && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-3">Lesen kutipan</dt>
            <dd className="text-right font-medium">{org.licenceNo}</dd>
          </div>
        )}
        <div className="flex justify-between gap-3">
          <dt className="text-ink-3">Negeri</dt>
          <dd className="text-right font-medium">{org.state}</dd>
        </div>
      </dl>
    </div>
  );
}

export function SectionTitle({ eyebrow, title, sub, center }: { eyebrow?: string; title: string; sub?: string; center?: boolean }) {
  return (
    <div className={cx('mb-8', center && 'text-center')}>
      {eyebrow && <p className="mb-2 text-sm font-bold uppercase tracking-wider text-gold">{eyebrow}</p>}
      <h2 className="text-[28px] font-semibold leading-tight md:text-4xl">{title}</h2>
      {sub && <p className={cx('mt-2 text-ink-3 md:text-lg', center && 'mx-auto max-w-2xl')}>{sub}</p>}
    </div>
  );
}

export function StatCounter({ value, label, icon }: { value: string; label: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white/10 p-4 text-center ring-1 ring-white/15">
      {icon && <div className="mb-1 flex justify-center text-gold">{icon}</div>}
      <p className="tabular font-display text-3xl font-bold text-white md:text-4xl">{value}</p>
      <p className="mt-1 text-sm text-white/75">{label}</p>
    </div>
  );
}

export { Users };
