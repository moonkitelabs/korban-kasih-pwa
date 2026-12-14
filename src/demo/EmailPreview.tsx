import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '@/store/store';
import { Tabs } from '@/components/ui';
import { DEMO_OTP, SUPPORT_EMAIL } from '@/brand';
import { rm } from '@/lib/money';
import { fmtDate, fmtDateTime } from '@/lib/dates';
import { publicUrl } from '@/lib/share';
import { trackingPath } from '@/lib/ids';
import { PKG_LABEL } from '@/lib/labels';
import { nextDue } from '@/lib/booking';

const TYPES = ['resit', 'status', 'otp', 'peringatan', 'tertunggak'] as const;
type T = (typeof TYPES)[number];

export default function EmailPreview() {
  const { type = 'resit' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const brand = useStore((s) => s.platform.brandName);
  const bookings = useStore((s) => s.bookings);
  const programmes = useStore((s) => s.programmes);
  const organisers = useStore((s) => s.organisers);
  const t = (TYPES.includes(type as T) ? type : 'resit') as T;
  const ref = params.get('ref');
  const b =
    bookings.find((x) => x.ref === ref) ??
    (t === 'peringatan' || t === 'tertunggak' ? bookings.find((x) => x.plan === 'instalment' && nextDue(x)) : bookings.find((x) => x.status === 'dibayar' && x.programmeId === 'prg_kh'))!;
  const p = programmes.find((x) => x.id === b.programmeId)!;
  const org = organisers.find((o) => o.id === p.organiserId)!;
  const pkg = p.packages.find((x) => x.id === b.packageId)!;
  const link = publicUrl(trackingPath(b.ref, b.token));
  const due = nextDue(b);

  const subject: Record<T, string> = {
    resit: `Resit tempahan qurban ${b.ref}`,
    status: `Kemas kini: qurban ${b.ref} telah disembelih`,
    otp: `Kod pengesahan ${brand}`,
    peringatan: `Peringatan: ansuran qurban ${b.ref} akan ditolak`,
    tertunggak: `Tindakan diperlukan: ansuran ${b.ref} tertunggak`,
  };

  return (
    <div className="min-h-screen bg-[#E9E4D6] px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <Link to="/demo" className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink-2 hover:text-brand"><ArrowLeft className="h-4 w-4" /> Panduan demo</Link>
        <Tabs<T> value={t} onChange={(v) => navigate(`/demo/emel/${v}${ref ? `?ref=${ref}` : ''}`)} items={[{ value: 'resit', label: 'Resit' }, { value: 'status', label: 'Status' }, { value: 'otp', label: 'OTP' }, { value: 'peringatan', label: 'Peringatan' }, { value: 'tertunggak', label: 'Tertunggak' }]} />
        <div className="mt-4 overflow-hidden rounded-2xl bg-white shadow-xl">
          <div className="border-b border-line bg-soft/60 px-5 py-3 text-sm">
            <p><span className="text-ink-3">Daripada:</span> {brand} &lt;{SUPPORT_EMAIL.replace('bantuan', 'noreply')}&gt;</p>
            <p><span className="text-ink-3">Kepada:</span> {b.payer.email}</p>
            <p className="font-semibold"><span className="font-normal text-ink-3">Subjek:</span> {subject[t]}</p>
          </div>
          <div className="bg-brand px-6 py-5 text-white">
            <p className="font-display text-2xl font-bold">{brand}</p>
          </div>
          <div className="space-y-4 px-6 py-6 text-[15px] leading-relaxed">
            <p>Assalamualaikum {t === 'otp' ? '' : b.payer.name},</p>
            {t === 'otp' && (
              <>
                <p>Kod pengesahan anda ialah:</p>
                <p className="rounded-xl bg-cream py-4 text-center font-mono text-4xl font-bold tracking-[0.4em] text-brand">{DEMO_OTP}</p>
                <p className="text-sm text-ink-3">Kod sah selama 5 minit. Jangan kongsi kod ini dengan sesiapa, termasuk ejen.</p>
              </>
            )}
            {t === 'resit' && (
              <>
                <p>Terima kasih. Bayaran anda telah diterima.</p>
                <table className="w-full text-sm">
                  <tbody>
                    {[
                      ['Rujukan', b.ref],
                      ['Program', p.title],
                      ['Pakej', `${PKG_LABEL[pkg.type]} × ${b.units}`],
                      ['Nama peserta', b.names.join(', ')],
                      ['Jumlah', rm(b.plan === 'instalment' ? b.instalment!.schedule[0].amount : b.total)],
                      ['Tarikh', fmtDateTime(b.paidAt ?? b.createdAt)],
                      ['Penerima rasmi', `${org.name} (${org.regNo})`],
                      ...(org.licenceNo ? [['Lesen kutipan', org.licenceNo]] : []),
                    ].map(([k, v]) => (
                      <tr key={k} className="border-b border-line"><td className="py-2 pr-4 text-ink-3">{k}</td><td className="py-2 font-medium">{v}</td></tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
            {t === 'status' && <p>Alhamdulillah, haiwan qurban anda ({[...new Set(b.allocations.map((a) => a.tag))].join(', ') || 'L-012'}) telah disembelih. Video sembelihan dan foto kini boleh dilihat melalui pautan semakan anda.</p>}
            {t === 'peringatan' && due && <p>Ansuran {due.no}/{b.instalment!.months} sebanyak <strong>{rm(due.amount)}</strong> akan ditolak melalui {b.instalment!.method} pada <strong>{fmtDate(due.due)}</strong>. Pastikan baki akaun mencukupi.</p>}
            {t === 'tertunggak' && due && (
              <p className="rounded-xl border border-bad-line bg-bad-bg p-4 text-bad">
                Ansuran {due.no} sebanyak <strong>{rm(due.amount)}</strong> yang perlu dibayar pada {fmtDate(due.due)} belum diterima. Qurban hanya dilaksanakan selepas bayaran penuh diterima sebelum {fmtDate(b.instalment!.finalDue)}.
              </p>
            )}
            {t !== 'otp' && (
              <p className="text-center">
                <a href={link} className="inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">{t === 'tertunggak' || t === 'peringatan' ? 'Bayar ansuran' : 'Semak status qurban'}</a>
              </p>
            )}
            <p className="rounded-xl border border-bad-line bg-bad-bg p-3 text-sm text-bad">{brand} TIDAK menerima bayaran ke akaun peribadi ejen. Bayar hanya melalui halaman bayaran rasmi.</p>
            <p className="text-xs text-ink-3">E-mel ini dihantar secara automatik. Pautan: {link}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
