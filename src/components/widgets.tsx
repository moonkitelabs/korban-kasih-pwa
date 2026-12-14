import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Copy, Download, MessageCircle, QrCode, Upload, FileText, MousePointerClick, ShoppingBag, Wallet } from 'lucide-react';
import { Button, cx, IconButton } from './ui';
import { Modal } from './overlays';
import { copyText, demoUrl, openWhatsApp, publicUrl } from '@/lib/share';
import { rm, num } from '@/lib/money';
import { toast } from '@/store/store';

/* ---------------- Stepper ---------------- */
export function Stepper({ steps, current, onStepClick }: { steps: string[]; current: number; onStepClick?: (i: number) => void }) {
  const pct = ((current + 1) / steps.length) * 100;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-semibold text-brand">
          Langkah {current + 1} daripada {steps.length}
        </span>
        <span className="text-ink-3">{steps[current]}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-soft" role="progressbar" aria-valuenow={current + 1} aria-valuemin={1} aria-valuemax={steps.length}>
        <div className="h-full rounded-full bg-brand transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>
      <ol className="mt-3 hidden gap-2 md:flex">
        {steps.map((s, i) => (
          <li key={s} className="flex-1">
            <button
              type="button"
              disabled={!onStepClick || i >= current}
              onClick={() => onStepClick?.(i)}
              className={cx(
                'flex w-full items-center gap-2 text-left text-xs font-semibold',
                i < current ? 'text-brand' : i === current ? 'text-ink' : 'text-ink-3',
                onStepClick && i < current && 'hover:underline',
              )}
            >
              <span className={cx('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px]', i < current ? 'bg-brand text-white' : i === current ? 'bg-gold text-gold-ink' : 'bg-soft text-ink-3')}>
                {i < current ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className="truncate">{s}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------------- Timeline ---------------- */
export interface TimelineItem {
  title: ReactNode;
  sub?: ReactNode;
  when?: ReactNode;
  state: 'done' | 'current' | 'todo';
  icon?: ReactNode;
  children?: ReactNode;
}
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="relative">
      {items.map((it, i) => (
        <li key={i} className="relative flex gap-4 pb-7 last:pb-0">
          {i < items.length - 1 && (
            <span className={cx('absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-0.5', it.state === 'done' ? 'bg-brand' : 'bg-line')} aria-hidden />
          )}
          <span
            className={cx(
              'relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2',
              it.state === 'done' && 'border-brand bg-brand text-white',
              it.state === 'current' && 'border-gold bg-[#FBF3E1] text-warn',
              it.state === 'todo' && 'border-line bg-white text-ink-3',
            )}
          >
            {it.state === 'done' ? <Check className="h-4 w-4" /> : it.icon ?? <span className="h-2 w-2 rounded-full bg-current" />}
          </span>
          <div className="min-w-0 flex-1 pt-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className={cx('font-semibold', it.state === 'todo' && 'text-ink-3')}>{it.title}</p>
              {it.when && <p className="text-xs text-ink-3">{it.when}</p>}
            </div>
            {it.sub && <p className="mt-0.5 text-sm text-ink-3">{it.sub}</p>}
            {it.children && <div className="mt-3">{it.children}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ---------------- Mock QR (deterministic SVG grid) ---------------- */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function MockQR({ value, size = 140, className }: { value: string; size?: number; className?: string }) {
  const n = 25;
  let seed = hash(value);
  const rnd = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
  const cells: ReactNode[] = [];
  const inFinder = (x: number, y: number) => (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (inFinder(x, y)) continue;
      if (rnd() > 0.52) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} />);
    }
  const finder = (x: number, y: number) => (
    <g key={`f${x}${y}`}>
      <rect x={x} y={y} width={7} height={7} />
      <rect x={x + 1} y={y + 1} width={5} height={5} fill="#fff" />
      <rect x={x + 2} y={y + 2} width={3} height={3} />
    </g>
  );
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} width={size} height={size} className={cx('rounded-lg bg-white', className)} shapeRendering="crispEdges" role="img" aria-label={`Kod QR untuk ${value}`}>
      <rect x={-1} y={-1} width={n + 2} height={n + 2} fill="#fff" />
      <g fill="#1C2B22">
        {cells}
        {finder(0, 0)}
        {finder(n - 7, 0)}
        {finder(0, n - 7)}
      </g>
    </svg>
  );
}

/* ---------------- Share link card ---------------- */
export function ShareLinkCard({ title, path, waText, stats, sub, compact }: { title: ReactNode; path: string; waText?: string; stats?: { clicks?: number; bookings: number; sales: number }; sub?: ReactNode; compact?: boolean }) {
  const [qr, setQr] = useState(false);
  const shown = publicUrl(path);
  const text = (waText ? waText + '\n' : '') + shown;
  return (
    <div className="min-w-0 rounded-[18px] border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold leading-snug">{title}</p>
          {sub && <p className="text-xs text-ink-3">{sub}</p>}
          <a href={demoUrl(path)} target="_blank" rel="noreferrer" className="mt-1 block truncate text-sm font-medium text-brand underline-offset-2 hover:underline">
            {shown.replace('https://', '')}
          </a>
        </div>
        {!compact && (
          <button onClick={() => setQr(true)} className="shrink-0 rounded-xl border border-line p-1 hover:bg-soft" aria-label="Papar kod QR">
            <MockQR value={path} size={56} />
          </button>
        )}
      </div>
      {stats && (
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-cream p-2.5 text-center text-xs">
          <div>
            <MousePointerClick className="mx-auto mb-0.5 h-4 w-4 text-ink-3" />
            <p className="tabular font-bold text-ink">{num(stats.clicks ?? 0)}</p>
            <p className="text-ink-3">klik</p>
          </div>
          <div>
            <ShoppingBag className="mx-auto mb-0.5 h-4 w-4 text-ink-3" />
            <p className="tabular font-bold text-ink">{num(stats.bookings)}</p>
            <p className="text-ink-3">tempahan</p>
          </div>
          <div>
            <Wallet className="mx-auto mb-0.5 h-4 w-4 text-ink-3" />
            <p className="tabular font-bold text-ink">{rm(stats.sales, { compact: true })}</p>
            <p className="text-ink-3">jualan</p>
          </div>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => copyText(demoUrl(path))}>
          <Copy className="h-4 w-4" /> Salin pautan
        </Button>
        <Button size="sm" variant="primary" onClick={() => openWhatsApp(text)}>
          <MessageCircle className="h-4 w-4" /> Kongsi ke WhatsApp
        </Button>
        {compact && (
          <Button size="sm" variant="ghost" onClick={() => setQr(true)}>
            <QrCode className="h-4 w-4" /> QR
          </Button>
        )}
      </div>
      <Modal open={qr} onClose={() => setQr(false)} title="Kod QR" size="sm">
        <div className="flex flex-col items-center gap-3 text-center">
          <MockQR value={path} size={220} />
          <p className="break-all text-sm text-ink-3">{shown}</p>
          <Button variant="outline" onClick={() => toast({ title: 'QR dimuat turun (demo)', body: 'Fail PNG akan dijana dalam versi sebenar.' })}>
            <Download className="h-4 w-4" /> Muat turun PNG
          </Button>
        </div>
      </Modal>
    </div>
  );
}

/* ---------------- OTP ---------------- */
export function OtpInput({ value, onChange, length = 6, invalid, autoFocus }: { value: string; onChange: (v: string) => void; length?: number; invalid?: boolean; autoFocus?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);
  const set = (i: number, ch: string) => {
    const arr = value.padEnd(length, ' ').split('');
    arr[i] = ch || ' ';
    onChange(arr.join('').replace(/\s+$/, '').replace(/ /g, ''));
  };
  return (
    <div className="flex justify-center gap-2" role="group" aria-label="Kod OTP">
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${i + 1}`}
          maxLength={1}
          value={value[i] ?? ''}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '');
            if (v.length > 1) {
              onChange(v.slice(0, length));
              refs.current[Math.min(length - 1, v.length)]?.focus();
              return;
            }
            set(i, v);
            if (v && i < length - 1) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !value[i] && i > 0) refs.current[i - 1]?.focus();
          }}
          onPaste={(e) => {
            const v = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
            if (v) {
              e.preventDefault();
              onChange(v);
            }
          }}
          className={cx(
            'h-14 w-11 rounded-xl border bg-white text-center text-xl font-bold tabular focus:outline-none focus:ring-2 sm:w-12',
            invalid ? 'border-bad focus:ring-bad/20' : 'border-line focus:border-brand focus:ring-brand/20',
          )}
        />
      ))}
    </div>
  );
}

/* ---------------- File upload mock ---------------- */
export function FileUploadMock({ label, fileName, onUpload, status }: { label: string; fileName?: string; onUpload: (name: string) => void; status?: ReactNode }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className={cx('flex items-center gap-3 rounded-2xl border p-3', fileName ? 'border-[#C5DCCB] bg-ok-bg/50' : 'border-dashed border-line bg-white')}>
      <div className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', fileName ? 'bg-brand text-white' : 'bg-soft text-ink-3')}>
        {fileName ? <FileText className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-snug">{label}</p>
        <p className="truncate text-xs text-ink-3">{busy ? 'Memuat naik…' : fileName ?? 'PDF, JPG atau PNG · maks 10MB'}</p>
      </div>
      {status}
      <Button
        size="sm"
        variant={fileName ? 'ghost' : 'outline'}
        disabled={busy}
        onClick={() => {
          setBusy(true);
          setTimeout(() => {
            setBusy(false);
            onUpload(label.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30) + '.pdf');
          }, 650);
        }}
      >
        {fileName ? 'Tukar' : 'Muat naik'}
      </Button>
    </div>
  );
}

export function CopyField({ value, label }: { value: string; label?: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-line bg-cream p-1.5 pl-3">
      <span className="min-w-0 flex-1 truncate text-sm font-medium">{value}</span>
      <IconButton label={label ?? 'Salin'} onClick={() => copyText(value)} className="h-9 w-9 bg-white">
        <Copy className="h-4 w-4" />
      </IconButton>
    </div>
  );
}
