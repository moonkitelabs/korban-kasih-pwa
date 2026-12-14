import { useShallow } from 'zustand/react/shallow';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarClock, LogOut, Mail, RotateCcw } from 'lucide-react';
import { useStore } from '@/store/store';
import { Button, Card, EmptyState, Field, Input, Notice, StatusChip } from '@/components/ui';
import { OtpInput } from '@/components/widgets';
import { effectiveStatus, nextDue, paidAmount } from '@/lib/booking';
import { fmtDate } from '@/lib/dates';
import { rm } from '@/lib/money';
import { PKG_LABEL } from '@/lib/labels';
import { maskEmail, trackingPath } from '@/lib/ids';
import { DEMO_OTP } from '@/brand';
import { DEMO_MEMBER_ID } from '@/demo/personas';

const SESSION_KEY = 'qq-saya-email';

export default function MyBookings() {
  const persona = useStore((s) => s.persona);
  const member = useStore((s) => s.members.find((m) => m.id === DEMO_MEMBER_ID));
  const [email, setEmail] = useState(persona.key === 'member' ? member?.email ?? '' : '');
  const [phase, setPhase] = useState<'email' | 'otp' | 'list'>(sessionStorage.getItem(SESSION_KEY) ? 'list' : 'email');
  const [otp, setOtp] = useState('');
  const [err, setErr] = useState('');
  const authed = sessionStorage.getItem(SESSION_KEY) ?? '';

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-semibold">Tempahan saya</h1>
      <p className="mt-1 text-ink-3">Lihat semua tempahan qurban anda menggunakan e-mel pembayar. Tiada kata laluan diperlukan.</p>
      {phase === 'email' && (
        <Card className="mt-6 max-w-md">
          <Field label="E-mel pembayar" htmlFor="em" hint={persona.key === 'member' ? 'Diisi untuk persona demo Siti Aminah.' : 'Demo: cuba siti.aminah@contoh.my'}>
            <Input id="em" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </Field>
          <Button className="mt-4" block disabled={!/^\S+@\S+\.\S+$/.test(email)} onClick={() => setPhase('otp')}>
            <Mail className="h-4 w-4" /> Hantar kod OTP
          </Button>
        </Card>
      )}
      {phase === 'otp' && (
        <Card className="mt-6 max-w-md text-center">
          <p className="font-semibold">Masukkan kod 6 digit</p>
          <p className="mb-4 text-sm text-ink-3">Dihantar ke {maskEmail(email)}</p>
          <OtpInput value={otp} onChange={(v) => { setOtp(v); setErr(''); }} invalid={!!err} autoFocus />
          {err && <p className="mt-2 text-sm font-semibold text-bad">{err}</p>}
          <p className="mt-2 text-xs text-ink-3">Demo: kod OTP ialah {DEMO_OTP}</p>
          <Button
            className="mt-4"
            block
            disabled={otp.length < 6}
            onClick={() => {
              if (otp !== DEMO_OTP) return setErr('Kod OTP tidak tepat.');
              sessionStorage.setItem(SESSION_KEY, email.trim().toLowerCase());
              setPhase('list');
            }}
          >
            Sahkan
          </Button>
          <button className="mt-3 text-sm font-semibold text-brand hover:underline" onClick={() => setPhase('email')}>Tukar e-mel</button>
        </Card>
      )}
      {phase === 'list' && (
        <BookingList
          email={authed || email.trim().toLowerCase()}
          onLogout={() => {
            sessionStorage.removeItem(SESSION_KEY);
            setOtp('');
            setPhase('email');
          }}
        />
      )}
    </div>
  );
}

function BookingList({ email, onLogout }: { email: string; onLogout: () => void }) {
  const bookings = useStore(useShallow((s) => s.bookings.filter((b) => b.payer.email.toLowerCase() === email)));
  const programmes = useStore((s) => s.programmes);
  const navigate = useNavigate();
  const groups = new Map<string, typeof bookings>();
  for (const b of [...bookings].sort((a, c) => c.createdAt.localeCompare(a.createdAt))) {
    const p = programmes.find((x) => x.id === b.programmeId);
    const y = p ? new Date(p.slaughterDates[0]).getFullYear() : 0;
    const label = y === 2027 ? 'Aidiladha 1448H / 2027' : y === 2026 ? 'Aidiladha 1447H / 2026' : String(y);
    groups.set(label, [...(groups.get(label) ?? []), b]);
  }
  const instalments = bookings.filter((b) => b.plan === 'instalment' && nextDue(b));
  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-3">Log masuk sebagai <strong className="text-ink">{email}</strong></p>
        <Button size="sm" variant="ghost" onClick={onLogout}><LogOut className="h-4 w-4" /> Log keluar</Button>
      </div>
      {instalments.length > 0 && (
        <Card className="border-[#C9D7E5] bg-info-bg">
          <p className="flex items-center gap-2 font-semibold text-info"><CalendarClock className="h-5 w-5" /> Ringkasan ansuran ANGKASA</p>
          {instalments.map((b) => {
            const n = nextDue(b)!;
            return (
              <div key={b.ref} className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 text-sm">
                <div>
                  <p className="font-semibold">{b.ref} · {rm(paidAmount(b))} / {rm(b.total)} dibayar</p>
                  <p className="text-ink-3">Ansuran seterusnya {rm(n.amount)} pada {fmtDate(n.due)}</p>
                </div>
                <Button size="sm" onClick={() => navigate(`/bayar/${b.ref}?ansuran=${n.no}`)}>Bayar ansuran</Button>
              </div>
            );
          })}
        </Card>
      )}
      {!bookings.length && <EmptyState title="Tiada tempahan" sub="Tiada tempahan dijumpai untuk e-mel ini." />}
      {[...groups.entries()].map(([label, list]) => (
        <section key={label}>
          <h2 className="mb-3 text-lg font-semibold">{label}</h2>
          <div className="space-y-3">
            {list.map((b) => {
              const p = programmes.find((x) => x.id === b.programmeId)!;
              const pkg = p.packages.find((x) => x.id === b.packageId);
              const st = effectiveStatus(b);
              return (
                <Card key={b.ref}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-sm font-bold text-brand">{b.ref}</p>
                      <p className="font-semibold">{p.title}</p>
                      <p className="text-sm text-ink-3">{pkg ? PKG_LABEL[pkg.type] : ''} × {b.units} · {rm(b.total)} · {fmtDate(b.createdAt)}</p>
                    </div>
                    <StatusChip status={st} />
                  </div>
                  <p className="mt-2 text-sm text-ink-2">{b.names.join(' · ')}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link to={trackingPath(b.ref, b.token)} className="inline-flex min-h-10 items-center gap-1 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover">
                      Semak status <ArrowRight className="h-4 w-4" />
                    </Link>
                    <button
                      onClick={() => {
                        const live = programmes.find((x) => x.status === 'live' && (x.id === p.id || (x.organiserId === p.organiserId && x.stream === p.stream)));
                        navigate(`/tempah/${(live ?? p).slug}`, { state: { names: b.names } });
                      }}
                      className="inline-flex min-h-10 items-center gap-1 rounded-full border border-line px-4 text-sm font-semibold hover:bg-soft"
                    >
                      <RotateCcw className="h-4 w-4" /> Tempah semula dengan nama yang sama
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      ))}
      <Notice tone="info">Tempahan dikumpulkan mengikut musim Aidiladha. Pautan semakan juga ada dalam e-mel resit anda.</Notice>
    </div>
  );
}
