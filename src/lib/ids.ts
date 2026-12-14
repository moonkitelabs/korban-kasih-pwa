import { BOOKING_PREFIX } from '@/brand';

const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';

export function token(len = 6, rand: () => number = Math.random) {
  let s = '';
  for (let i = 0; i < len; i++) s += ALPHA[Math.floor(rand() * ALPHA.length)];
  return s;
}
export function uid(prefix = 'id') {
  return `${prefix}_${token(8)}`;
}
export function bookingRef(seq: number) {
  return `${BOOKING_PREFIX}-${String(seq).padStart(4, '0')}`;
}
export function trackingPath(ref: string, tok: string) {
  return `/t/${ref}-${tok}`;
}
/** Split "QQ27-0142-k7f3x9" into ref + token */
export function parseRefToken(s: string): { ref: string; token: string } | null {
  const m = s.match(/^([A-Z0-9]+-\d{4})-([a-z0-9]{4,10})$/);
  if (!m) return null;
  return { ref: m[1], token: m[2] };
}
export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 48);
}
/** Deterministic PRNG for seed data */
export function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function maskIc(ic: string) {
  const digits = ic.replace(/\D/g, '');
  return `${digits.slice(0, 6)}-XX-XX${digits.slice(-2)}`;
}
export function maskPhone(p: string) {
  const digits = p.replace(/\D/g, '');
  return `${digits.slice(0, 3)}-XXX ${digits.slice(-4)}`;
}
export function maskEmail(e: string) {
  const [u, dom] = e.split('@');
  if (!dom) return e;
  return `${u.slice(0, 2)}${'•'.repeat(Math.max(2, u.length - 2))}@${dom}`;
}
