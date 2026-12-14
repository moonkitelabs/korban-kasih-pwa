import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { useStore } from '@/store/store';
import { Button, EmptyState, LinkButton } from '@/components/ui';
import { MockQR } from '@/components/widgets';
import { fmtDateLong } from '@/lib/dates';
import { trackingPath } from '@/lib/ids';
import { publicUrl } from '@/lib/share';
import { HIJRI_LABEL } from '@/brand';

export default function Certificate() {
  const { ref, n } = useParams();
  const [params] = useSearchParams();
  const b = useStore((s) => s.bookings.find((x) => x.ref === ref));
  const p = useStore((s) => s.programmes.find((x) => x.id === b?.programmeId));
  const org = useStore((s) => s.organisers.find((o) => o.id === p?.organiserId));
  const animals = useStore((s) => s.animals);
  const brand = useStore((s) => s.platform.brandName);
  const idx = Number(n) - 1;
  if (!b || !p || !org || !b.names[idx] || params.get('t') !== b.token) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState title="Sijil tidak dijumpai" sub="Pautan sijil tidak sah." action={<LinkButton to="/">Ke laman utama</LinkButton>} />
      </div>
    );
  }
  const alloc = b.allocations[idx];
  const animal = animals.find((a) => a.tag === alloc?.tag);
  const date = animal?.slaughteredAt ?? p.slaughterDates[0];
  const verify = trackingPath(b.ref, b.token);

  return (
    <div className="min-h-screen bg-[#E9E4D6] px-4 py-6 print:bg-white print:p-0">
      <style>{`@media print { @page { size: A4 landscape; margin: 0; } }`}</style>
      <div className="no-print mx-auto mb-4 flex max-w-[1000px] flex-wrap items-center justify-between gap-2">
        <Link to={verify} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink-2 hover:text-brand">
          <ArrowLeft className="h-4 w-4" /> Kembali ke semakan
        </Link>
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Cetak / simpan sebagai PDF
        </Button>
      </div>
      <div className="mx-auto aspect-[297/210] w-full max-w-[1000px] overflow-hidden bg-white shadow-xl print:max-w-none print:shadow-none">
        <div className="m-[2.2%] flex h-[95.6%] flex-col border-[3px] border-brand p-[1%]">
          <div className="flex h-full flex-col items-center border border-gold px-[6%] py-[3%] text-center">
            <p className="font-display text-[clamp(18px,3.2vw,34px)] text-brand" dir="rtl" lang="ar">
              بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
            </p>
            <p className="mt-[1.5%] text-[clamp(9px,1.2vw,13px)] font-bold uppercase tracking-[0.3em] text-gold">{HIJRI_LABEL}</p>
            <h1 className="mt-[1%] font-display text-[clamp(26px,5vw,56px)] font-bold text-brand-dark">Sijil Qurban</h1>
            <p className="mt-[1.5%] text-[clamp(10px,1.4vw,15px)] text-ink-2">Dengan ini disahkan bahawa ibadah qurban telah dilaksanakan bagi pihak</p>
            <p className="mt-[1.5%] border-b-2 border-gold px-6 pb-1 font-display text-[clamp(20px,3.6vw,40px)] font-semibold text-ink">{b.names[idx]}</p>
            <div className="mt-[3%] grid w-full grid-cols-2 gap-x-8 gap-y-1 text-left text-[clamp(9px,1.25vw,14px)] md:grid-cols-4">
              <Info k="Haiwan" v={`${animal?.type === 'kambing' ? 'Kambing' : 'Lembu'} ${alloc?.tag ?? '—'}${animal?.capacity === 7 ? ` · bahagian ${alloc?.shareNo}/7` : ''}`} />
              <Info k="Program" v={p.title} />
              <Info k={p.country ? 'Negara' : 'Tempat'} v={p.country ? `${p.region}, ${p.country}` : p.locationLabel} />
              <Info k="Tarikh sembelihan" v={fmtDateLong(date)} />
            </div>
            <div className="mt-auto flex w-full items-end justify-between gap-4">
              <Sign label="Wakil penganjur" name={org.name} />
              <div className="flex flex-col items-center">
                <MockQR value={verify} size={86} />
                <p className="mt-1 font-mono text-[clamp(8px,1vw,11px)] text-ink-3">Rujukan {b.ref}</p>
                <p className="text-[clamp(7px,0.85vw,10px)] text-ink-3">{publicUrl(verify).replace('https://', '')}</p>
              </div>
              <Sign label="Platform" name={brand} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <p className="text-[0.8em] font-semibold uppercase tracking-wide text-ink-3">{k}</p>
      <p className="font-semibold text-ink">{v}</p>
    </div>
  );
}
function Sign({ label, name }: { label: string; name: string }) {
  return (
    <div className="w-[30%] text-center">
      <div className="h-[clamp(24px,4vw,44px)]" />
      <div className="border-t border-ink/60 pt-1">
        <p className="text-[clamp(8px,1.1vw,12px)] font-semibold">{label}</p>
        <p className="text-[clamp(7px,0.95vw,11px)] text-ink-3">{name}</p>
      </div>
    </div>
  );
}
