import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, CreditCard, Hourglass, Landmark, Lock, Mail, MessageCircle, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { useStore } from '@/store/store';
import { AntiScamNotice, Button, cx, EmptyState, LinkButton, Notice } from '@/components/ui';
import { CopyField } from '@/components/widgets';
import { effectiveStatus, nextDue } from '@/lib/booking';
import { rm } from '@/lib/money';
import { fmtDate, fmtDateTime, hoursLeft } from '@/lib/dates';
import { trackingPath } from '@/lib/ids';
import { demoUrl, openWhatsApp, publicUrl } from '@/lib/share';
import type { Transaction } from '@/data/types';

const FPX_BANKS = ['Maybank2u', 'CIMB Clicks', 'Bank Islam', 'RHB Now', 'Public Bank', 'Bank Rakyat', 'Hong Leong Connect', 'AmOnline', 'Bank Muamalat', 'Affin Bank', 'Alliance Bank', 'BSN'];

function useBookingCtx() {
  const { ref } = useParams();
  const b = useStore((s) => s.bookings.find((x) => x.ref === ref));
  const p = useStore((s) => s.programmes.find((x) => x.id === b?.programmeId));
  const org = useStore((s) => s.organisers.find((o) => o.id === p?.organiserId));
  return { ref, b, p, org };
}

export function Gateway() {
  const { b, p, org } = useBookingCtx();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const brand = useStore((s) => s.platform.brandName);
  const payBooking = useStore((s) => s.payBooking);
  const markPending = useStore((s) => s.markPending);
  const [method, setMethod] = useState<Transaction['method']>('fpx');
  const [bank, setBank] = useState('');
  const [busy, setBusy] = useState<string>('');

  if (!b || !p || !org) {
    return (
      <GatewayShell brand={brand}>
        <EmptyState title="Pautan bayaran tidak sah" sub="Rujukan tempahan tidak dijumpai." action={<LinkButton to="/">Ke laman utama</LinkButton>} />
      </GatewayShell>
    );
  }
  const st = effectiveStatus(b);
  if (st === 'tamat_tempoh') return <ExpiredPage />;
  const instNo = params.get('ansuran') ? Number(params.get('ansuran')) : undefined;
  const item = b.plan === 'instalment' ? (instNo ? b.instalment?.schedule.find((i) => i.no === instNo) : nextDue(b)) : undefined;
  const alreadyPaid = b.plan === 'instalment' ? !item || !!item.paidAt : st !== 'menunggu_bayaran';
  if (alreadyPaid) {
    return (
      <GatewayShell brand={brand}>
        <div className="text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-brand" />
          <h1 className="mt-3 text-xl font-semibold">Tempahan ini telah dibayar</h1>
          <p className="mt-1 text-sm text-ink-3">Rujukan {b.ref}. Tiada bayaran lanjut diperlukan sekarang.</p>
          <LinkButton to={trackingPath(b.ref, b.token)} className="mt-5">Semak status tempahan</LinkButton>
        </div>
      </GatewayShell>
    );
  }
  const amount = item ? item.amount : b.total;
  const isInstalment = b.plan === 'instalment' && item;
  const effMethod: Transaction['method'] = isInstalment && item!.no > 1 && b.instalment?.method === 'Potongan gaji (BPA)' ? 'bpa' : method;

  const act = (kind: 'ok' | 'fail' | 'pending') => {
    if (method === 'fpx' && !bank && kind !== 'fail') {
      setBank(FPX_BANKS[0]);
    }
    setBusy(kind);
    setTimeout(() => {
      if (kind === 'ok') {
        payBooking(b.ref, { method: isInstalment && b.instalment?.method === 'DuitNow AutoDebit' && item!.no === 1 ? 'duitnow' : effMethod, bank: bank || (method === 'fpx' ? FPX_BANKS[0] : undefined), instalmentNo: item?.no });
        navigate(`/bayar/${b.ref}/berjaya${item ? `?ansuran=${item.no}` : ''}`);
      } else if (kind === 'fail') navigate(`/bayar/${b.ref}/gagal`);
      else {
        markPending(b.ref);
        navigate(`/bayar/${b.ref}/tertunda`);
      }
    }, 900);
  };

  return (
    <GatewayShell brand={brand}>
      <div className="grid gap-6 md:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Bayaran kepada</p>
            <p className="mt-1 font-semibold text-slate-900">{brand} bagi pihak</p>
            <p className="font-semibold text-slate-900">{org.name}</p>
            <p className="text-xs text-slate-500">No. pendaftaran {org.regNo}{org.licenceNo ? ` · Lesen ${org.licenceNo}` : ''}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
            <p className="text-xs text-slate-500">Rujukan</p>
            <p className="font-mono font-semibold text-slate-900">{b.ref}</p>
            <p className="mt-2 text-xs text-slate-500">Butiran</p>
            <p className="text-sm text-slate-800">{p.title}{isInstalment ? ` · Ansuran ${item!.no}/${b.instalment!.months}` : ''}</p>
            <p className="mt-3 text-xs text-slate-500">Jumlah</p>
            <p className="tabular text-3xl font-bold text-slate-900">{rm(amount)}</p>
          </div>
          {b.status === 'menunggu_bayaran' && (
            <p className="flex items-center gap-2 text-xs text-slate-500">
              <Clock className="h-4 w-4" /> Pautan sah sehingga {fmtDateTime(b.expiresAt)} ({hoursLeft(b.expiresAt)} jam lagi)
            </p>
          )}
        </div>
        <div>
          <div className="flex gap-2" role="tablist" aria-label="Kaedah bayaran">
            {([
              ['fpx', 'FPX (perbankan internet)', <Landmark key="i" className="h-4 w-4" />],
              ['card', 'Kad debit / kredit', <CreditCard key="c" className="h-4 w-4" />],
            ] as const).map(([k, l, icon]) => (
              <button
                key={k}
                role="tab"
                aria-selected={method === k}
                onClick={() => setMethod(k)}
                className={cx('flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold', method === k ? 'border-[#2B4C7E] bg-[#EEF3FA] text-[#2B4C7E]' : 'border-slate-200 text-slate-600 hover:bg-slate-50')}
              >
                {icon} {l}
              </button>
            ))}
          </div>
          {method === 'fpx' ? (
            <div className="mt-4">
              <p className="mb-2 text-sm font-semibold text-slate-800">Pilih bank</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {FPX_BANKS.map((x) => (
                  <button key={x} onClick={() => setBank(x)} className={cx('min-h-11 rounded-lg border px-2 text-xs font-semibold', bank === x ? 'border-[#2B4C7E] bg-[#EEF3FA] text-[#2B4C7E]' : 'border-slate-200 text-slate-700 hover:bg-slate-50')}>
                    {x}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <input className="min-h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" placeholder="Nombor kad (demo)" defaultValue="4111 1111 1111 1111" aria-label="Nombor kad" />
              <div className="grid grid-cols-2 gap-3">
                <input className="min-h-11 rounded-lg border border-slate-200 px-3 text-sm" defaultValue="12/29" aria-label="Tarikh luput" />
                <input className="min-h-11 rounded-lg border border-slate-200 px-3 text-sm" defaultValue="123" aria-label="CVV" />
              </div>
            </div>
          )}
          <div className="mt-6 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-800">Simulasi keputusan bayaran (demo)</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button disabled={!!busy} onClick={() => act('ok')} className="min-h-12 rounded-lg bg-emerald-700 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60">
                {busy === 'ok' ? 'Memproses…' : 'Berjaya'}
              </button>
              <button disabled={!!busy} onClick={() => act('fail')} className="min-h-12 rounded-lg bg-red-700 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-60">
                {busy === 'fail' ? 'Memproses…' : 'Gagal'}
              </button>
              <button disabled={!!busy} onClick={() => act('pending')} className="min-h-12 rounded-lg bg-amber-500 text-sm font-bold text-slate-900 hover:bg-amber-600 disabled:opacity-60">
                {busy === 'pending' ? 'Memproses…' : 'Tertunda'}
              </button>
            </div>
          </div>
          <Link to={`/p/${p.slug}`} className="mt-4 inline-block text-sm font-semibold text-slate-500 hover:underline">
            Batal dan kembali
          </Link>
        </div>
      </div>
    </GatewayShell>
  );
}

function GatewayShell({ children, brand }: { children: React.ReactNode; brand: string }) {
  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8" style={{ fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' }}>
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-800">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2B4C7E] text-white">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">Gerbang Pembayaran (demo)</p>
              <p className="text-xs text-slate-500">Sambungan selamat · untuk {brand}</p>
            </div>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">FPX · Visa · Mastercard</span>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 md:p-7">{children}</div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4" /> Halaman pihak ketiga simulasi. Tiada wang sebenar diproses.
        </p>
      </div>
    </div>
  );
}

export function PaymentSuccess() {
  const { b, p, org } = useBookingCtx();
  const [params] = useSearchParams();
  const animals = useStore((s) => s.animals);
  if (!b || !p || !org) return <NotFound />;
  const path = trackingPath(b.ref, b.token);
  const instNo = params.get('ansuran');
  const tags = [...new Set(b.allocations.map((a) => a.tag))];
  const fillOf = (tag: string) => {
    const a = animals.find((x) => x.tag === tag);
    return a;
  };
  const waText = `Assalamualaikum. Tempahan qurban saya (${b.ref}) untuk ${p.title} telah berjaya. Semak status di sini:\n${publicUrl(path)}`;
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="rounded-[24px] border border-line bg-white p-6 text-center md:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-ok-bg">
          <CheckCircle2 className="h-9 w-9 text-brand" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold md:text-3xl">{instNo && Number(instNo) > 1 ? `Ansuran ${instNo} diterima` : 'Bayaran berjaya'}</h1>
        <p className="mt-1 text-ink-3">Jazakallahu khairan. Tempahan anda telah disahkan.</p>
        <div className="mt-5 inline-flex flex-col items-center rounded-2xl bg-cream px-6 py-3">
          <span className="text-xs text-ink-3">Rujukan tempahan</span>
          <span className="font-mono text-2xl font-bold tracking-wide text-brand">{b.ref}</span>
        </div>
        <p className="mt-4 flex items-center justify-center gap-2 text-sm text-ink-2">
          <Mail className="h-4 w-4 text-brand" /> Resit dihantar ke e-mel <strong>{b.payer.email}</strong>
        </p>
        {tags.length > 0 && (
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {tags.map((t) => {
              const a = fillOf(t);
              const n = b.allocations.filter((x) => x.tag === t).map((x) => x.shareNo);
              return (
                <span key={t} className="rounded-full bg-ok-bg px-3 py-1.5 text-sm font-semibold text-ok">
                  {a?.type === 'kambing' ? 'Kambing' : 'Lembu'} {t} · bahagian {n.join(', ')}
                </span>
              );
            })}
          </div>
        )}
        {b.plan === 'instalment' && b.instalment && (
          <p className="mt-4 rounded-xl bg-info-bg px-4 py-2 text-sm text-info">
            Ansuran {b.instalment.schedule.filter((i) => i.paidAt).length}/{b.instalment.months} dibayar. Ansuran seterusnya: {nextDue(b) ? `${rm(nextDue(b)!.amount)} pada ${fmtDate(nextDue(b)!.due)}` : 'tiada'}
          </p>
        )}
      </div>

      <div className="mt-5 rounded-[20px] border border-line bg-white p-5">
        <p className="font-semibold">Pautan semakan peribadi anda</p>
        <p className="mb-3 text-sm text-ink-3">Simpan pautan ini. Anda boleh semak status, video dan sijil tanpa log masuk.</p>
        <CopyField value={demoUrl(path)} label="Salin pautan semakan" />
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <LinkButton to={path}>Lihat status tempahan</LinkButton>
          <Button variant="outline" onClick={() => openWhatsApp(waText)}>
            <MessageCircle className="h-4 w-4" /> Kongsi ke WhatsApp
          </Button>
        </div>
        <Link to={`/demo/emel/resit?ref=${b.ref}`} className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">
          Pratonton e-mel resit
        </Link>
      </div>
    </div>
  );
}

export function PaymentFailed() {
  const { b } = useBookingCtx();
  if (!b) return <NotFound />;
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className="rounded-[24px] border border-line bg-white p-6 text-center md:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-bad-bg">
          <XCircle className="h-9 w-9 text-bad" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold">Bayaran tidak berjaya</h1>
        <p className="mt-2 text-ink-2">
          <strong>Tiada wang ditolak</strong> daripada akaun anda. Tempahan {b.ref} masih disimpan selama 48 jam.
        </p>
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <LinkButton to={`/bayar/${b.ref}`}>
            <RefreshCw className="h-4 w-4" /> Cuba lagi
          </LinkButton>
          <LinkButton to={`/bayar/${b.ref}`} variant="outline">
            <CreditCard className="h-4 w-4" /> Tukar kaedah bayaran
          </LinkButton>
        </div>
        <p className="mt-4 text-sm text-ink-3">Masalah berterusan? Hubungi kami di WhatsApp.</p>
      </div>
      <AntiScamNotice className="mt-5" compact />
    </div>
  );
}

export function PaymentPending() {
  const { b } = useBookingCtx();
  if (!b) return <NotFound />;
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className="rounded-[24px] border border-line bg-white p-6 text-center md:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-warn-bg">
          <Hourglass className="h-9 w-9 text-warn" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold">Bayaran sedang diproses</h1>
        <p className="mt-2 text-ink-2">Bank anda belum mengesahkan transaksi untuk {b.ref}.</p>
        <Notice tone="warn" className="mt-5 text-left" title="Jangan bayar dua kali">
          Status akan dikemas kini secara automatik. Jika bayaran tidak disahkan dalam 48 jam, pautan bayaran akan tamat tempoh dan sebarang potongan akan dipulangkan oleh bank.
        </Notice>
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <LinkButton to={trackingPath(b.ref, b.token)} variant="outline">Semak status</LinkButton>
          <LinkButton to={`/bayar/${b.ref}`}>Kembali ke halaman bayaran</LinkButton>
        </div>
      </div>
    </div>
  );
}

export function ExpiredPage() {
  const { b, p } = useBookingCtx();
  const brand = useStore((s) => s.platform.brandName);
  return (
    <GatewayShell brand={brand}>
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
          <AlertCircle className="h-8 w-8 text-slate-500" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-slate-900">Pautan bayaran tamat tempoh (48 jam)</h1>
        <p className="mt-2 text-sm text-slate-600">
          Pautan bayaran untuk {b?.ref ?? 'tempahan ini'} telah tamat tempoh pada {fmtDateTime(b?.expiresAt)}. Tiada bayaran diterima. Sila buat tempahan baharu.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          {p && <LinkButton to={`/p/${p.slug}${b?.agentCode ? `?ref=${b.agentCode}` : ''}`}>Tempah semula</LinkButton>}
          <LinkButton to="/semak-ejen" variant="outline">Semak ejen</LinkButton>
        </div>
      </div>
    </GatewayShell>
  );
}

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <EmptyState title="Tempahan tidak dijumpai" action={<LinkButton to="/">Ke laman utama</LinkButton>} />
    </div>
  );
}
