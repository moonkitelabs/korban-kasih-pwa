import { useShallow } from 'zustand/react/shallow';
import { useState } from 'react';
import { BadgeCheck, Loader2, Mail, SearchCheck, UserX } from 'lucide-react';
import { useStore } from '@/store/store';
import { Button, Field, Input, Notice, Select } from '@/components/ui';
import { OtpInput } from '@/components/widgets';
import { DEMO_OTP } from '@/brand';
import { maskEmail, maskIc } from '@/lib/ids';

export function MemberVerify({ defaultKoperasiId, onVerified }: { defaultKoperasiId?: string; onVerified: (memberId: string) => void }) {
  const koperasi = useStore(useShallow((s) => s.koperasi.filter((k) => k.status === 'approved')));
  const members = useStore((s) => s.members);
  const verifiedId = useStore((s) => s.verifiedMemberId);
  const setVerified = useStore((s) => s.setVerifiedMember);
  const [kop, setKop] = useState(defaultKoperasiId ?? '');
  const [idv, setIdv] = useState('');
  const [phase, setPhase] = useState<'form' | 'looking' | 'otp' | 'notfound' | 'done'>(verifiedId ? 'done' : 'form');
  const [memberId, setMemberId] = useState<string | undefined>(verifiedId);
  const [otp, setOtp] = useState('');
  const [otpErr, setOtpErr] = useState('');
  const [sending, setSending] = useState(false);

  const member = members.find((m) => m.id === memberId);
  const kopOf = (id?: string) => koperasi.find((k) => k.id === id);

  const lookup = () => {
    setPhase('looking');
    setTimeout(() => {
      const q = idv.trim().toUpperCase().replace(/\s/g, '');
      const qDigits = q.replace(/-/g, '');
      const m = members.find(
        (x) => x.koperasiId === kop && (x.memberNo.toUpperCase() === q || x.ic.replace(/-/g, '') === qDigits),
      );
      if (m) {
        setMemberId(m.id);
        setPhase('otp');
      } else setPhase('notfound');
    }, 800);
  };

  const verify = () => {
    if (otp !== DEMO_OTP) {
      setOtpErr('Kod OTP tidak tepat. Sila cuba lagi.');
      return;
    }
    setVerified(memberId);
    setPhase('done');
  };

  if (phase === 'done' && member) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl border border-[#C5DCCB] bg-ok-bg p-4">
          <BadgeCheck className="mt-0.5 h-6 w-6 shrink-0 text-brand" />
          <div>
            <p className="font-bold text-brand">Ahli disahkan: {member.name} · {kopOf(member.koperasiId)?.shortName}</p>
            <p className="mt-0.5 text-sm text-ink-2">
              No. ahli {member.memberNo} · No. KP {maskIc(member.ic)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => onVerified(member.id)}>Teruskan</Button>
          <Button
            variant="ghost"
            onClick={() => {
              setVerified(undefined);
              setMemberId(undefined);
              setOtp('');
              setPhase('form');
            }}
          >
            Bukan anda? Sahkan ahli lain
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Notice tone="info">Program ini untuk ahli koperasi berdaftar di bawah ANGKASA sahaja. Kami akan semak senarai ahli dan hantar kod OTP ke e-mel berdaftar anda.</Notice>
      {(phase === 'form' || phase === 'looking' || phase === 'notfound') && (
        <>
          <Field label="Koperasi anda" htmlFor="kop" required>
            <Select id="kop" value={kop} onChange={(e) => setKop(e.target.value)}>
              <option value="">Pilih koperasi</option>
              {koperasi.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="No. kad pengenalan atau No. ahli" htmlFor="idv" required hint="Contoh demo: 850312-10-5524 atau KGS-00123 (Koperasi Guru Selangor). Cuba juga No. KP lain untuk melihat ralat.">
            <Input id="idv" value={idv} onChange={(e) => setIdv(e.target.value)} placeholder="cth. 850312-10-5524" autoComplete="off" />
          </Field>
          {phase === 'notfound' && (
            <div className="flex items-start gap-3 rounded-2xl border border-bad-line bg-bad-bg p-4 text-bad" role="alert">
              <UserX className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-bold">Tiada dalam senarai ahli. Hubungi koperasi anda.</p>
                <p className="mt-0.5 text-sm">Pastikan koperasi yang dipilih betul. Senarai ahli dikemas kini oleh koperasi melalui Biro Angkasa.</p>
              </div>
            </div>
          )}
          <Button onClick={lookup} disabled={!kop || idv.trim().length < 5 || phase === 'looking'}>
            {phase === 'looking' ? <Loader2 className="h-4 w-4 animate-spin" /> : <SearchCheck className="h-4 w-4" />}
            {phase === 'looking' ? 'Menyemak senarai ahli…' : 'Semak keahlian'}
          </Button>
        </>
      )}
      {phase === 'otp' && member && (
        <div className="rounded-2xl border border-line bg-white p-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-ok-bg text-brand">
            <Mail className="h-6 w-6" />
          </div>
          <p className="mt-3 font-semibold">Kod OTP telah dihantar</p>
          <p className="text-sm text-ink-3">ke e-mel berdaftar {maskEmail(member.email)}</p>
          <div className="mt-4">
            <OtpInput
              value={otp}
              onChange={(v) => {
                setOtp(v);
                setOtpErr('');
              }}
              invalid={!!otpErr}
              autoFocus
            />
          </div>
          {otpErr && <p className="mt-2 text-sm font-semibold text-bad" role="alert">{otpErr}</p>}
          <p className="mt-2 text-xs text-ink-3">Demo: kod OTP ialah {DEMO_OTP}</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button onClick={verify} disabled={otp.length < 6}>
              Sahkan
            </Button>
            <Button
              variant="ghost"
              disabled={sending}
              onClick={() => {
                setSending(true);
                setTimeout(() => setSending(false), 1200);
              }}
            >
              {sending ? 'Menghantar…' : 'Hantar semula kod'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
