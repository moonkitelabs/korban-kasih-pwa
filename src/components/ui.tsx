import { forwardRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { AlertTriangle, BadgeCheck, Check, ChevronDown, Info, ShieldAlert, Inbox } from 'lucide-react';
import { STATUS, type Tone } from '@/lib/labels';
import { rm } from '@/lib/money';
import { fmtDate } from '@/lib/dates';
import { useStore } from '@/store/store';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

/* ---------------- Buttons ---------------- */
type Variant = 'primary' | 'gold' | 'outline' | 'ghost' | 'danger' | 'soft';
type Size = 'sm' | 'md' | 'lg';
const btnBase =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed select-none whitespace-nowrap';
const btnVariant: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-hover active:bg-brand-dark',
  gold: 'bg-gold text-gold-ink hover:brightness-95',
  outline: 'border border-line bg-white text-ink hover:bg-soft',
  ghost: 'text-ink-2 hover:bg-soft',
  danger: 'bg-bad text-white hover:brightness-110',
  soft: 'bg-soft text-ink hover:bg-line',
};
const btnSize: Record<Size, string> = {
  sm: 'min-h-9 px-3.5 text-sm',
  md: 'min-h-11 px-5 text-[15px]',
  lg: 'min-h-12 px-6 text-base',
};
export function btnClass(variant: Variant = 'primary', size: Size = 'md', extra?: string) {
  return cx(btnBase, btnVariant[variant], btnSize[size], extra);
}

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; block?: boolean }>(
  ({ variant = 'primary', size = 'md', block, className, type = 'button', ...rest }, ref) => (
    <button ref={ref} type={type} className={btnClass(variant, size, cx(block && 'w-full', className))} {...rest} />
  ),
);

export function LinkButton({ variant = 'primary', size = 'md', block, className, ...rest }: LinkProps & { variant?: Variant; size?: Size; block?: boolean }) {
  return <Link className={btnClass(variant, size, cx(block && 'w-full', className))} {...rest} />;
}

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx('inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-2 hover:bg-soft', className)}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ---------------- Card ---------------- */
export function Card({ className, children, pad = true, ...rest }: React.HTMLAttributes<HTMLDivElement> & { pad?: boolean }) {
  return (
    <div className={cx('min-w-0 rounded-[18px] border border-line bg-white', pad && 'p-5', className)} {...rest}>
      {children}
    </div>
  );
}
export function CardHeader({ title, sub, action, icon }: { title: ReactNode; sub?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        {icon && <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-soft text-brand">{icon}</div>}
        <div>
          <h3 className="text-lg font-semibold leading-tight">{title}</h3>
          {sub && <p className="mt-0.5 text-sm text-ink-3">{sub}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

/* ---------------- Badges ---------------- */
const toneClass: Record<Tone, string> = {
  ok: 'bg-ok-bg text-ok',
  warn: 'bg-warn-bg text-warn',
  bad: 'bg-bad-bg text-bad',
  neutral: 'bg-soft text-ink-2',
  info: 'bg-info-bg text-info',
  brand: 'bg-brand text-white',
  gold: 'bg-gold text-gold-ink',
};
export function Badge({ tone = 'neutral', children, className, icon }: { tone?: Tone; children: ReactNode; className?: string; icon?: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', toneClass[tone], className)}>
      {icon}
      {children}
    </span>
  );
}
export function StatusChip({ status, className }: { status: string; className?: string }) {
  const s = STATUS[status] ?? { label: status, tone: 'neutral' as Tone };
  return (
    <Badge tone={s.tone} className={className}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden />
      {s.label}
    </Badge>
  );
}
export function VerifiedBadge({ small }: { small?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full bg-ok-bg font-semibold text-ok', small ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs')}>
      <BadgeCheck className={small ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden />
      Penganjur disahkan
    </span>
  );
}
export function SampleTag({ children = 'Data contoh' }: { children?: ReactNode }) {
  return <span className="rounded-md border border-dashed border-gold px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-warn">{children}</span>;
}

/* ---------------- Money / dates ---------------- */
export function Money({ v, className, strong }: { v: number; className?: string; strong?: boolean }) {
  return <span className={cx('tabular whitespace-nowrap', strong && 'font-semibold', className)}>{rm(v)}</span>;
}
export function DateText({ v }: { v?: string }) {
  return <span className="whitespace-nowrap">{fmtDate(v)}</span>;
}

/* ---------------- Notices ---------------- */
export function AntiScamNotice({ compact, className }: { compact?: boolean; className?: string }) {
  const text = useStore((s) => s.platform.antiScam);
  return (
    <div role="note" className={cx('flex gap-3 rounded-2xl border border-bad-line bg-bad-bg text-bad', compact ? 'p-3 text-sm' : 'p-4', className)}>
      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div>
        {!compact && <p className="font-bold">Amaran penipuan</p>}
        <p className={cx(compact ? '' : 'mt-0.5', 'leading-snug')}>
          <TextWithBold text={text} />
        </p>
      </div>
    </div>
  );
}
function TextWithBold({ text }: { text: string }) {
  const parts = text.split(/(TIDAK)/);
  return (
    <>
      {parts.map((p, i) => (p === 'TIDAK' ? <strong key={i}>{p}</strong> : <span key={i}>{p}</span>))}
    </>
  );
}

export function Notice({ tone = 'info', title, children, icon, className }: { tone?: 'info' | 'warn' | 'ok' | 'bad'; title?: ReactNode; children?: ReactNode; icon?: ReactNode; className?: string }) {
  const map = {
    info: 'bg-info-bg text-info border-[#C9D7E5]',
    warn: 'bg-warn-bg text-warn border-[#EBD7A9]',
    ok: 'bg-ok-bg text-ok border-[#C5DCCB]',
    bad: 'bg-bad-bg text-bad border-bad-line',
  };
  const Ico = tone === 'warn' ? AlertTriangle : tone === 'ok' ? Check : tone === 'bad' ? ShieldAlert : Info;
  return (
    <div className={cx('flex gap-3 rounded-2xl border p-4 text-sm', map[tone], className)}>
      <span className="mt-0.5 shrink-0">{icon ?? <Ico className="h-5 w-5" aria-hidden />}</span>
      <div className="leading-snug">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
      </div>
    </div>
  );
}

/* ---------------- Stat tile ---------------- */
export function Stat({ label, value, sub, icon, tone }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; tone?: 'gold' | 'brand' }) {
  return (
    <div className={cx('rounded-[18px] border p-4', tone === 'brand' ? 'border-brand bg-brand text-white' : tone === 'gold' ? 'border-gold/50 bg-[#FBF3E1]' : 'border-line bg-white')}>
      <div className="flex items-center justify-between gap-2">
        <p className={cx('text-[13px] font-medium', tone === 'brand' ? 'text-white/80' : 'text-ink-3')}>{label}</p>
        {icon && <span className={tone === 'brand' ? 'text-gold' : 'text-brand'}>{icon}</span>}
      </div>
      <p className="tabular mt-1.5 text-2xl font-bold tracking-tight">{value}</p>
      {sub && <p className={cx('mt-0.5 text-xs', tone === 'brand' ? 'text-white/75' : 'text-ink-3')}>{sub}</p>}
    </div>
  );
}

/* ---------------- Form fields ---------------- */
export function Field({ label, hint, error, children, required, htmlFor, className }: { label: ReactNode; hint?: ReactNode; error?: ReactNode; children: ReactNode; required?: boolean; htmlFor?: string; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
        {required && <span className="text-bad"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink-3">{hint}</p>}
      {error && (
        <p className="mt-1 text-xs font-semibold text-bad" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
const inputCls =
  'w-full min-h-11 rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink placeholder:text-ink-3/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-soft disabled:text-ink-2';
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(({ className, invalid, ...rest }, ref) => (
  <input ref={ref} className={cx(inputCls, invalid && 'border-bad focus:border-bad focus:ring-bad/20', className)} {...rest} />
));
export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(inputCls, 'min-h-24 py-2.5', className)} {...rest} />;
}
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select className={cx(inputCls, 'appearance-none pr-10', className)} {...rest}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
    </div>
  );
}
export function Checkbox({ checked, onChange, children, id, className }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; id?: string; className?: string }) {
  return (
    <label htmlFor={id} className={cx('flex cursor-pointer items-start gap-3 text-sm leading-snug', className)}>
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#1F5135]" />
      <span>{children}</span>
    </label>
  );
}
export function RadioCard({ checked, onSelect, title, sub, right, disabled, name, tooltip }: { checked: boolean; onSelect: () => void; title: ReactNode; sub?: ReactNode; right?: ReactNode; disabled?: boolean; name: string; tooltip?: string }) {
  return (
    <label
      title={tooltip}
      className={cx(
        'flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition-colors',
        checked ? 'border-brand bg-ok-bg/60 ring-1 ring-brand' : 'border-line bg-white hover:bg-soft/60',
        disabled && 'cursor-not-allowed opacity-50 hover:bg-white',
      )}
    >
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onSelect} className="h-5 w-5 shrink-0 accent-[#1F5135]" />
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{title}</div>
        {sub && <div className="mt-0.5 text-sm text-ink-3">{sub}</div>}
      </div>
      {right}
    </label>
  );
}
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-3 text-sm font-medium">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors', checked ? 'bg-brand' : 'bg-line')}
      >
        <span className={cx('absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-6' : 'left-1')} />
      </button>
      {label}
    </label>
  );
}

/* ---------------- Tabs ---------------- */
export function Tabs<T extends string>({ value, onChange, items, className }: { value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode; count?: number }[]; className?: string }) {
  return (
    <div role="tablist" className={cx('no-scrollbar flex gap-1 overflow-x-auto max-w-full rounded-full bg-soft p-1', className)}>
      {items.map((it) => (
        <button
          key={it.value}
          role="tab"
          aria-selected={value === it.value}
          onClick={() => onChange(it.value)}
          className={cx(
            'min-h-9 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors',
            value === it.value ? 'bg-white text-brand shadow-sm' : 'text-ink-2 hover:text-ink',
          )}
        >
          {it.label}
          {it.count !== undefined && <span className="ml-1.5 rounded-full bg-line px-1.5 text-xs text-ink-2">{it.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Empty / Skeleton / Placeholder ---------------- */
export function EmptyState({ title, sub, icon, action }: { title: string; sub?: ReactNode; icon?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[18px] border border-dashed border-line bg-white/60 px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-brand">{icon ?? <Inbox className="h-6 w-6" />}</div>
      <p className="font-semibold">{title}</p>
      {sub && <p className="mt-1 max-w-sm text-sm text-ink-3">{sub}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('skeleton rounded-xl', className)} aria-hidden />;
}
export function ImagePlaceholder({ label, className, icon, tone = 'green' }: { label: string; className?: string; icon?: ReactNode; tone?: 'green' | 'gold' | 'cream' }) {
  const bg = tone === 'gold' ? 'bg-[#EFE3C4] text-[#7A5410]' : tone === 'cream' ? 'bg-soft text-ink-3' : 'bg-[#DCE7DF] text-brand';
  return (
    <div className={cx('relative flex items-center justify-center overflow-hidden rounded-2xl', bg, className)} role="img" aria-label={label}>
      <svg className="absolute inset-0 h-full w-full opacity-[0.12]" aria-hidden>
        <defs>
          <pattern id="diag" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="14" stroke="currentColor" strokeWidth="2" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#diag)" />
      </svg>
      <div className="relative flex flex-col items-center gap-1.5 px-3 text-center text-xs font-semibold uppercase tracking-wide">
        {icon}
        <span>{label}</span>
      </div>
    </div>
  );
}

/* ---------------- Progress ---------------- */
export function Progress({ value, className, tone = 'brand' }: { value: number; className?: string; tone?: 'brand' | 'gold' }) {
  return (
    <div className={cx('h-2 w-full overflow-hidden rounded-full bg-soft', className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx('h-full rounded-full transition-all duration-500', tone === 'gold' ? 'bg-gold' : 'bg-brand')} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

/* ---------------- Page header ---------------- */
export function PageHeader({ title, sub, actions, eyebrow }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && <div className="mb-1 text-sm font-semibold text-gold">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold md:text-[28px]">{title}</h1>
        {sub && <p className="mt-1 text-ink-3">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function KeyVal({ k, v, className }: { k: ReactNode; v: ReactNode; className?: string }) {
  return (
    <div className={cx('flex items-start justify-between gap-4 py-2 text-sm', className)}>
      <span className="text-ink-3">{k}</span>
      <span className="text-right font-medium">{v}</span>
    </div>
  );
}

export function Collapse({ title, children, defaultOpen }: { title: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="border-b border-line">
      <button type="button" className="flex min-h-12 w-full items-center justify-between gap-3 py-3 text-left font-semibold" aria-expanded={open} onClick={() => setOpen(!open)}>
        {title}
        <ChevronDown className={cx('h-5 w-5 shrink-0 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && <div className="pb-4 text-sm leading-relaxed text-ink-2">{children}</div>}
    </div>
  );
}
