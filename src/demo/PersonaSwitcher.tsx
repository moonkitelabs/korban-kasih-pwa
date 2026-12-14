import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Check, ChevronDown, FlaskConical, RotateCcw } from 'lucide-react';
import { useStore } from '@/store/store';
import { cx } from '@/components/ui';
import { Modal } from '@/components/overlays';
import { Button } from '@/components/ui';
import { PERSONAS, personaId } from './personas';

export function PersonaSwitcher() {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const persona = useStore((s) => s.persona);
  const setPersona = useStore((s) => s.setPersona);
  const resetDemo = useStore((s) => s.resetDemo);
  const extra = useStore((s) => s.extraPersonaOrgIds);
  const orgs = useStore((s) => s.organisers);
  const navigate = useNavigate();
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);

  const phone = /^\/(ejen|pelaksana)/.test(loc.pathname);
  const raised = /^\/(p|tempah)\//.test(loc.pathname);
  const current = personaId(persona);
  const currentLabel =
    PERSONAS.find((p) => p.id === current)?.label ?? `Penganjur: ${orgs.find((o) => o.id === persona.organiserId)?.shortName ?? ''}`;

  const extraDefs = extra
    .map((id) => orgs.find((o) => o.id === id))
    .filter(Boolean)
    .map((o) => ({ id: `org:${o!.id}`, label: `Penganjur: ${o!.name}`, sub: 'Didaftarkan dalam demo', persona: { key: 'organiser' as const, organiserId: o!.id }, home: '/penganjur' }));

  return (
    <div className={cx('no-print fixed left-3 z-[45]', phone ? 'bottom-[76px] md:bottom-3' : raised ? 'bottom-20 lg:bottom-3' : 'bottom-3')}>
      {open && (
        <div className="anim-fade mb-2 w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-2xl bg-[#111A14] text-white shadow-2xl ring-1 ring-white/10">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gold">Mod demo</p>
              <p className="text-xs text-white/60">Tukar persona untuk melihat portal lain</p>
            </div>
          </div>
          <ul className="max-h-[50vh] overflow-y-auto py-1">
            {[...PERSONAS, ...extraDefs].map((p) => {
              const active = p.id === current;
              return (
                <li key={p.id}>
                  <button
                    className={cx('flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left hover:bg-white/10', active && 'bg-white/10')}
                    onClick={() => {
                      setPersona(p.persona);
                      navigate(p.home);
                      setOpen(false);
                    }}
                  >
                    <span className={cx('flex h-5 w-5 shrink-0 items-center justify-center rounded-full border', active ? 'border-gold bg-gold text-[#111A14]' : 'border-white/30')}>
                      {active && <Check className="h-3 w-3" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-tight">{p.label}</span>
                      <span className="block truncate text-xs text-white/55">{p.sub}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="grid grid-cols-2 gap-2 border-t border-white/10 p-3">
            <Link to="/demo" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-white/10 text-sm font-semibold hover:bg-white/20">
              <BookOpen className="h-4 w-4" /> Panduan demo
            </Link>
            <button onClick={() => setConfirm(true)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-white/10 text-sm font-semibold hover:bg-white/20">
              <RotateCcw className="h-4 w-4" /> Reset data demo
            </button>
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#111A14] px-4 text-sm font-semibold text-white shadow-lg ring-1 ring-white/10 hover:bg-black"
      >
        <FlaskConical className="h-4 w-4 text-gold" />
        <span>Mod demo</span>
        <span className="hidden max-w-[180px] truncate text-white/60 sm:inline">· {currentLabel}</span>
        <ChevronDown className={cx('h-4 w-4 transition-transform', open && 'rotate-180')} />
      </button>
      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Reset data demo?"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                resetDemo();
                setConfirm(false);
                setOpen(false);
                navigate('/demo');
              }}
            >
              Ya, reset
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-2">Semua tempahan, kelulusan dan perubahan yang dibuat semasa demo akan dipadam dan data contoh asal dipulihkan.</p>
      </Modal>
    </div>
  );
}

/** Drives the simulated upload queue in the implementer app, wherever the user is. */
export function UploadTicker() {
  const tick = useStore((s) => s.tickUploads);
  const active = useStore((s) => s.online && s.uploadQueue.some((q) => q.state === 'uploading'));
  useEffect(() => {
    if (!active) return;
    const t = setInterval(tick, 450);
    return () => clearInterval(t);
  }, [active, tick]);
  return null;
}
