import Link from 'next/link';
import { Panel } from '@/components/panel';
import { StockBadge } from '@/components/status-badge';
import type { ShopPosition } from '@/lib/reports';

export function LowStock({ items }: { items: ShopPosition['low_stock'] }) {
  return (
    <Panel title="Running low" flush
      action={items.length > 0 && (
        <Link href="/admin/products?stock=low" className="text-sm font-medium text-primary underline-offset-4 hover:underline">See all</Link>
      )}>
      {items.length === 0 ? (
        <p className="px-5 pt-2 pb-6 text-sm text-muted-foreground">Everything is above its reorder level.</p>
      ) : (
        <ul className="divide-y border-t">
          {items.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
              <Link href={`/admin/purchases/new?product=${p.id}`} className="truncate underline-offset-4 hover:underline" title={`Reorder ${p.name}`}>{p.name}</Link>
              <StockBadge qty={p.stock_qty} reorderLevel={p.reorder_level} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
