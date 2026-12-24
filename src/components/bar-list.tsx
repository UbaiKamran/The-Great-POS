import { formatMoney } from '@/lib/money';

export interface BarListItem {
  name: string;
  paisa: number;
  detail?: string;
}

export function BarList({ items, empty = 'No sales in this period.' }: { items: BarListItem[]; empty?: string }) {
  if (items.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>;
  const max = Math.max(...items.map((i) => i.paisa), 1);
  return (
    <ul className="space-y-3.5">
      {items.map((item) => (
        <li key={item.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate" title={item.name}>
              {item.name}
              {item.detail && <span className="ml-2 text-xs text-muted-foreground">{item.detail}</span>}
            </span>
            <span className="shrink-0 font-medium tabular-nums">{formatMoney(item.paisa)}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-r bg-muted" aria-hidden="true">
            <div className="h-full rounded-r bg-chart-1" style={{ width: `${Math.max((item.paisa / max) * 100, 0.5)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
