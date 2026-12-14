const BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
const BULAN_PENUH = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];

const d = (v: string | Date) => (typeof v === 'string' ? new Date(v) : v);

/** 14 Dis 2026 */
export function fmtDate(v?: string | Date) {
  if (!v) return '—';
  const x = d(v);
  return `${x.getDate()} ${BULAN[x.getMonth()]} ${x.getFullYear()}`;
}
export function fmtDateLong(v?: string | Date) {
  if (!v) return '—';
  const x = d(v);
  return `${HARI[x.getDay()]}, ${x.getDate()} ${BULAN_PENUH[x.getMonth()]} ${x.getFullYear()}`;
}
export function fmtDateTime(v?: string | Date) {
  if (!v) return '—';
  const x = d(v);
  const hh = String(x.getHours()).padStart(2, '0');
  const mm = String(x.getMinutes()).padStart(2, '0');
  return `${fmtDate(x)}, ${hh}:${mm}`;
}
export function fmtMonth(v: string | Date) {
  const x = d(v);
  return `${BULAN[x.getMonth()]} ${String(x.getFullYear()).slice(2)}`;
}
export function monthKey(v: string | Date) {
  const x = d(v);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`;
}
export function monthLabelFromKey(k: string) {
  const [y, m] = k.split('-').map(Number);
  return `${BULAN[m - 1]} ${String(y).slice(2)}`;
}
export function addMonths(v: string | Date, n: number) {
  const x = new Date(d(v));
  const day = x.getDate();
  x.setDate(1);
  x.setMonth(x.getMonth() + n);
  const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  x.setDate(Math.min(day, last));
  return x;
}
export function addHours(v: string | Date, h: number) {
  return new Date(d(v).getTime() + h * 3600_000);
}
export function addDays(v: string | Date, n: number) {
  return new Date(d(v).getTime() + n * 86400_000);
}
export function relTime(v: string | Date, now = new Date()) {
  const diff = (now.getTime() - d(v).getTime()) / 1000;
  if (diff < 60) return 'baru sahaja';
  if (diff < 3600) return `${Math.floor(diff / 60)} minit lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)} hari lalu`;
  return fmtDate(v);
}
export function hoursLeft(v: string | Date, now = new Date()) {
  return Math.max(0, Math.round((d(v).getTime() - now.getTime()) / 3600_000));
}
export const nowIso = () => new Date().toISOString();
