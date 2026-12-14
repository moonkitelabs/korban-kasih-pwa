import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, MessageCircle, X, ChevronLeft } from 'lucide-react';
import { BRAND_ADDRESS, BRAND_COMPANY, SUPPORT_EMAIL } from '@/brand';
import { useStore } from '@/store/store';
import { btnClass, cx, IconButton, LinkButton, StatusChip } from '@/components/ui';
import { PERSONAS } from '@/demo/personas';

export function Logo({ light, small }: { light?: boolean; small?: boolean }) {
  const brand = useStore((s) => s.platform.brandName);
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 64 64" className={small ? 'h-7 w-7' : 'h-9 w-9'} aria-hidden>
        <rect width="64" height="64" rx="16" fill={light ? '#FBF8F1' : '#1F5135'} />
        <path d="M32 13c-7.5 6.2-11.5 12.4-11.5 19.5a11.5 11.5 0 0 0 23 0C43.5 25.4 39.5 19.2 32 13z" fill="#C9962E" />
        <path d="M32 27v19" stroke={light ? '#FBF8F1' : '#1F5135'} strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className={cx('font-display font-bold tracking-tight', small ? 'text-lg' : 'text-xl', light ? 'text-white' : 'text-brand')}>{brand}</span>
    </span>
  );
}

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/* ===================== Public ===================== */
const NAV = [
  { to: '/program', label: 'Program' },
  { to: '/#cara', label: 'Cara ia berfungsi' },
  { to: '/senarai-penganjur', label: 'Penganjur' },
  { to: '/semak-ejen', label: 'Semak ejen' },
  { to: '/soalan-lazim', label: 'Soalan lazim' },
];

export function WhatsAppFab() {
  const wa = useStore((s) => s.platform.whatsapp);
  const { pathname } = useLocation();
  const raised = /^\/(p|tempah)\//.test(pathname);
  return (
    <a
      href={`https://wa.me/${wa}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Hubungi kami di WhatsApp"
      className={cx(
        'no-print fixed right-4 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#1F7A45] px-4 font-semibold text-white shadow-lg hover:bg-[#186338]',
        raised ? 'bottom-20 lg:bottom-4' : 'bottom-4',
      )}
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname, loc.hash]);
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" aria-label="Laman utama">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="rounded-full px-3 py-2 text-[15px] font-medium text-ink-2 hover:bg-soft hover:text-ink">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <LinkButton to="/saya" variant="ghost">
            Tempahan saya
          </LinkButton>
          <LinkButton to="/program" variant="primary">
            Tempah sekarang
          </LinkButton>
        </div>
        <IconButton label={open ? 'Tutup menu' : 'Buka menu'} className="lg:hidden" onClick={() => setOpen(!open)}>
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </IconButton>
      </div>
      {open && (
        <nav className="anim-fade border-t border-line bg-cream px-4 pb-4 lg:hidden" aria-label="Menu mudah alih">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="flex min-h-12 items-center border-b border-line/60 font-medium">
              {n.label}
            </Link>
          ))}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <LinkButton to="/saya" variant="outline">
              Tempahan saya
            </LinkButton>
            <LinkButton to="/program">Tempah sekarang</LinkButton>
          </div>
        </nav>
      )}
    </header>
  );
}

export function PublicFooter() {
  const brand = useStore((s) => s.platform.brandName);
  return (
    <footer className="no-print mt-16 bg-brand-dark text-white/85">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/70">
            Platform qurban berbilang penganjur. Setiap bayaran melalui halaman bayaran rasmi, setiap haiwan dengan bukti.
          </p>
          <p className="mt-4 text-xs leading-relaxed text-white/60">
            {BRAND_COMPANY}
            <br />
            {BRAND_ADDRESS}
            <br />
            {SUPPORT_EMAIL}
          </p>
        </div>
        <div>
          <p className="mb-3 font-semibold text-white">Platform</p>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-gold" to="/program">Semua program</Link></li>
            <li><Link className="hover:text-gold" to="/senarai-penganjur">Penganjur disahkan</Link></li>
            <li><Link className="hover:text-gold" to="/semak-ejen">Semak ejen</Link></li>
            <li><Link className="hover:text-gold" to="/penganjur/daftar">Daftar sebagai penganjur</Link></li>
            <li><Link className="hover:text-gold" to="/ejen/daftar">Daftar sebagai ejen</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 font-semibold text-white">Maklumat</p>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-gold" to="/tentang">Tentang {brand}</Link></li>
            <li><Link className="hover:text-gold" to="/soalan-lazim">Soalan lazim</Link></li>
            <li><Link className="hover:text-gold" to="/polisi/privasi">Notis privasi (PDPA)</Link></li>
            <li><Link className="hover:text-gold" to="/polisi/terma">Terma penggunaan</Link></li>
            <li><Link className="hover:text-gold" to="/polisi/pemulangan">Polisi pemulangan</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        © 2026 {brand}. Prototaip demo — semua data adalah contoh.
      </div>
    </footer>
  );
}

export function PublicLayout({ bare }: { bare?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      {!bare && <PublicFooter />}
      <WhatsAppFab />
    </div>
  );
}

/* ===================== Portal (desktop sidebar) ===================== */
export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
  badge?: number;
}

export function PortalLayout({ nav, title, subtitle, status, accent }: { nav: NavItem[]; title: string; subtitle: string; status?: string; accent?: string }) {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const navigate = useNavigate();
  const setPersona = useStore((s) => s.setPersona);
  useEffect(() => setOpen(false), [loc.pathname]);

  const side = (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-5">
        <Link to="/" aria-label="Laman awam">
          <Logo light small />
        </Link>
        <div className="mt-5 rounded-2xl bg-white/8 p-3 ring-1 ring-white/10">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gold">{accent ?? 'Portal'}</p>
          <p className="mt-0.5 font-semibold leading-snug text-white">{title}</p>
          <p className="text-xs text-white/65">{subtitle}</p>
          {status && (
            <div className="mt-2">
              <StatusChip status={status} />
            </div>
          )}
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4" aria-label="Navigasi portal">
        {nav.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              cx(
                'flex min-h-11 items-center gap-3 rounded-xl px-3 text-[14.5px] font-medium transition-colors',
                isActive ? 'bg-white text-brand' : 'text-white/80 hover:bg-white/10 hover:text-white',
              )
            }
          >
            <span className="shrink-0 [&>svg]:h-[18px] [&>svg]:w-[18px]">{n.icon}</span>
            <span className="flex-1">{n.label}</span>
            {!!n.badge && <span className="rounded-full bg-gold px-2 text-xs font-bold text-gold-ink">{n.badge}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <button
          onClick={() => {
            setPersona({ key: 'guest' });
            navigate('/');
          }}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-white/70 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-[18px] w-[18px]" /> Log keluar (ke laman awam)
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-72">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-72 bg-brand-dark lg:block">{side}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <aside className="anim-fade absolute inset-y-0 left-0 w-72 bg-brand-dark">{side}</aside>
        </div>
      )}
      <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-cream/95 px-4 backdrop-blur lg:hidden">
        <IconButton label="Buka menu" onClick={() => setOpen(true)}>
          <Menu className="h-6 w-6" />
        </IconButton>
        <span className="truncate font-semibold">{title}</span>
      </header>
      <main className="mx-auto w-full min-w-0 max-w-[1280px] px-4 py-6 pb-24 md:px-8 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}

/* ===================== Phone app ===================== */
export function PhoneAppLayout({ tabs, title, right, banner, back }: { tabs: NavItem[]; title: ReactNode; right?: ReactNode; banner?: ReactNode; back?: string }) {
  return (
    <div className="min-h-screen bg-[#E9E4D6] md:py-6">
      <div className="relative mx-auto flex min-h-screen max-w-[440px] flex-col bg-cream md:min-h-[calc(100vh-3rem)] md:overflow-hidden md:rounded-[32px] md:shadow-2xl md:ring-1 md:ring-line">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-brand px-3 text-white">
          {back ? (
            <Link to={back} aria-label="Kembali" className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10">
              <ChevronLeft className="h-6 w-6" />
            </Link>
          ) : (
            <span className="pl-1">
              <Logo light small />
            </span>
          )}
          <div className="min-w-0 flex-1 truncate text-right text-sm font-semibold">{title}</div>
          {right}
        </header>
        {banner}
        <main className="flex-1 px-4 pb-28 pt-4">
          <Outlet />
        </main>
        <nav className="no-print fixed bottom-0 left-1/2 z-30 grid w-full max-w-[440px] -translate-x-1/2 border-t border-line bg-white md:absolute md:bottom-0" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }} aria-label="Tab aplikasi">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) => cx('flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold', isActive ? 'text-brand' : 'text-ink-3')}
            >
              {({ isActive }) => (
                <>
                  <span className={cx('rounded-full px-4 py-1 [&>svg]:h-5 [&>svg]:w-5', isActive && 'bg-ok-bg')}>{t.icon}</span>
                  {t.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}

/* ===================== Persona gate ===================== */
export function PersonaGate({ want, organiser, children }: { want: string[]; organiser?: boolean; children: ReactNode }) {
  const persona = useStore((s) => s.persona);
  const setPersona = useStore((s) => s.setPersona);
  const extra = useStore((s) => s.extraPersonaOrgIds);
  const orgs = useStore((s) => s.organisers);
  if (want.includes(persona.key) && (!organiser || persona.organiserId)) return <>{children}</>;
  const options = PERSONAS.filter((p) => want.includes(p.persona.key));
  const extraOpts = organiser ? extra.map((id) => ({ id, label: `Penganjur: ${orgs.find((o) => o.id === id)?.name ?? id}`, persona: { key: 'organiser' as const, organiserId: id } })) : [];
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream p-4">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-6 text-center">
        <Logo />
        <h1 className="mt-5 text-xl font-semibold">Log masuk diperlukan</h1>
        <p className="mt-1 text-sm text-ink-3">Dalam demo ini, pilih persona untuk masuk ke portal ini. Log masuk sebenar tiada dalam prototaip.</p>
        <div className="mt-5 grid gap-2">
          {[...options, ...extraOpts].map((o) => (
            <button key={o.id} className={btnClass('outline', 'md', 'w-full justify-start')} onClick={() => setPersona(o.persona)}>
              Masuk sebagai {o.label}
            </button>
          ))}
        </div>
        <Link to="/" className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">
          Kembali ke laman awam
        </Link>
      </div>
    </div>
  );
}
