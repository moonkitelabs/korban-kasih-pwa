import type { InstalmentItem } from '@/data/types';
import { instalmentItemStatus } from '@/lib/booking';
import { fmtDate } from '@/lib/dates';
import { rm } from '@/lib/money';
import { StatusChip, cx } from './ui';

export function InstalmentTable({ items, preview, onPay }: { items: InstalmentItem[]; preview?: boolean; onPay?: (no: number) => void }) {
  const firstUnpaid = items.find((i) => !i.paidAt)?.no;
  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <table className="w-full text-sm">
        <thead className="bg-soft/60 text-left text-xs uppercase tracking-wide text-ink-3">
          <tr>
            <th className="px-3 py-2">Ansuran</th>
            <th className="px-3 py-2">Tarikh</th>
            <th className="px-3 py-2 text-right">Amaun</th>
            {!preview && <th className="px-3 py-2 text-right">Status</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((i, idx) => {
            const st = instalmentItemStatus(i);
            return (
              <tr key={i.no} className={cx('border-t border-line', idx === items.length - 1 && 'font-semibold')}>
                <td className="px-3 py-2.5">
                  {i.no} / {items.length}
                  {preview && i.no === 1 && <span className="ml-2 text-xs font-semibold text-brand">hari ini</span>}
                  {idx === items.length - 1 && <span className="ml-2 text-xs font-semibold text-warn">akhir</span>}
                </td>
                <td className="px-3 py-2.5">{fmtDate(i.due)}</td>
                <td className="tabular px-3 py-2.5 text-right">{rm(i.amount)}</td>
                {!preview && (
                  <td className="px-3 py-2.5 text-right">
                    {onPay && !i.paidAt && i.no === firstUnpaid ? (
                      <button onClick={() => onPay(i.no)} className="rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover">
                        Bayar ansuran
                      </button>
                    ) : (
                      <StatusChip status={st} />
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
