import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { cx, EmptyState } from './ui';

export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  sort?: (row: T) => string | number;
  align?: 'left' | 'right' | 'center';
  className?: string;
  hideOnMobile?: boolean;
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  onRowClick,
  search,
  searchPlaceholder = 'Cari…',
  toolbar,
  pageSize = 10,
  footer,
  empty,
  initialSort,
  dense,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (r: T) => string;
  onRowClick?: (r: T) => void;
  search?: (r: T) => string;
  searchPlaceholder?: string;
  toolbar?: ReactNode;
  pageSize?: number;
  footer?: ReactNode;
  empty?: ReactNode;
  initialSort?: { key: string; dir: 'asc' | 'desc' };
  dense?: boolean;
}) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    let r = rows;
    if (q.trim() && search) {
      const needle = q.trim().toLowerCase();
      r = r.filter((x) => search(x).toLowerCase().includes(needle));
    }
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col?.sort) {
        const f = col.sort;
        r = [...r].sort((a, b) => {
          const va = f(a);
          const vb = f(b);
          const c = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb));
          return sort.dir === 'asc' ? c : -c;
        });
      }
    }
    return r;
  }, [rows, q, sort, columns, search]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages - 1);
  const view = filtered.slice(cur * pageSize, cur * pageSize + pageSize);

  return (
    <div className="overflow-hidden rounded-[18px] border border-line bg-white">
      {(search || toolbar) && (
        <div className="flex flex-col gap-3 border-b border-line p-3 lg:flex-row lg:items-center">
          {search && (
            <div className="relative lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(0);
                }}
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholder}
                className="min-h-10 w-full rounded-full border border-line bg-cream pl-9 pr-4 text-sm focus:border-brand focus:outline-none"
              />
            </div>
          )}
          {toolbar && <div className="flex flex-1 flex-wrap items-center gap-2">{toolbar}</div>}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-line bg-soft/50 text-left text-xs uppercase tracking-wide text-ink-3">
              {columns.map((c) => {
                const active = sort?.key === c.key;
                return (
                  <th key={c.key} scope="col" className={cx('whitespace-nowrap px-3 py-2.5 font-semibold', c.align === 'right' && 'text-right', c.align === 'center' && 'text-center', c.hideOnMobile && 'hidden md:table-cell', c.className)}>
                    {c.sort ? (
                      <button
                        className={cx('inline-flex items-center gap-1 uppercase hover:text-ink', active && 'text-ink')}
                        onClick={() => setSort({ key: c.key, dir: active && sort?.dir === 'desc' ? 'asc' : 'desc' })}
                      >
                        {c.header}
                        {active && (sort?.dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {view.map((r) => (
              <tr
                key={rowKey(r)}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                onKeyDown={onRowClick ? (e) => e.key === 'Enter' && onRowClick(r) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                className={cx('border-b border-line/70 last:border-0', onRowClick && 'cursor-pointer hover:bg-cream focus:bg-cream focus:outline-none')}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cx('px-3 align-middle', dense ? 'py-2' : 'py-3', c.align === 'right' && 'text-right', c.align === 'center' && 'text-center', c.hideOnMobile && 'hidden md:table-cell', c.className)}>
                    {c.render(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {footer && <tfoot>{footer}</tfoot>}
        </table>
      </div>
      {!view.length && <div className="p-4">{empty ?? <EmptyState title="Tiada rekod" sub="Cuba ubah carian atau penapis." />}</div>}
      {filtered.length > pageSize && (
        <div className="flex items-center justify-between gap-3 border-t border-line px-3 py-2 text-sm text-ink-3">
          <span>
            {cur * pageSize + 1}–{Math.min(filtered.length, (cur + 1) * pageSize)} daripada {filtered.length}
          </span>
          <div className="flex items-center gap-1">
            <button className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-soft disabled:opacity-40" disabled={cur === 0} onClick={() => setPage(cur - 1)} aria-label="Halaman sebelum">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="tabular px-1">
              {cur + 1} / {pages}
            </span>
            <button className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-soft disabled:opacity-40" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} aria-label="Halaman seterusnya">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function FilterSelect({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="min-h-10 rounded-full border border-line bg-white px-3.5 pr-8 text-sm font-medium focus:border-brand focus:outline-none"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
