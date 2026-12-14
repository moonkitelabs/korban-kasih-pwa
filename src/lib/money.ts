const fmt = new Intl.NumberFormat('ms-MY', { style: 'currency', currency: 'MYR' });
const fmt0 = new Intl.NumberFormat('ms-MY', { style: 'currency', currency: 'MYR', maximumFractionDigits: 0 });

/** RM 1,250.00 */
export function rm(n: number, opts?: { compact?: boolean }) {
  const v = Number.isFinite(n) ? n : 0;
  const s = (opts?.compact ? fmt0 : fmt).format(v);
  // Intl gives "RM 1,250.00" or "RM1,250.00" depending on engine; normalise to a space
  return s.replace(/^RM\s?/, 'RM ').replace(/^-RM\s?/, '-RM ');
}

export function rmShort(n: number) {
  if (Math.abs(n) >= 1_000_000) return `RM ${(n / 1_000_000).toFixed(2)}j`;
  if (Math.abs(n) >= 10_000) return `RM ${(n / 1000).toFixed(1)}k`;
  return rm(n, { compact: true });
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

export function num(n: number) {
  return new Intl.NumberFormat('ms-MY').format(n);
}

export function localMoney(n: number, code: string) {
  return `${code} ${new Intl.NumberFormat('ms-MY', { maximumFractionDigits: 0 }).format(n)}`;
}
