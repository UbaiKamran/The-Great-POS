'use client';

import { useTransition } from 'react';
import { StockBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatMoney } from '@/lib/money';
import { toggleProductStatus } from './actions';
import { EditProduct, type CategoryItem, type ProductItem } from './product-dialog';
import { AdjustStock } from './stock-adjust-dialog';

export function ProductsTable({ products, categories }: { products: ProductItem[]; categories: CategoryItem[] }) {
  const [isPending, startTransition] = useTransition();
  if (products.length === 0) return <p className="px-5 py-12 text-center text-sm text-muted-foreground">No products found.</p>;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>Category</TableHead>
          <TableHead className="text-right">Cost</TableHead>
          <TableHead className="text-right">Price</TableHead>
          <TableHead className="text-right">Stock</TableHead>
          <TableHead><span className="sr-only">Actions</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((p) => (
          <TableRow key={p.id}>
            <TableCell className="whitespace-normal">
              <p className="font-medium">{p.name}</p>
              <p className="text-xs text-muted-foreground">{[p.sku, p.barcode].filter(Boolean).join(' · ')}</p>
            </TableCell>
            <TableCell>{p.categories?.name ?? <span className="text-muted-foreground">None</span>}</TableCell>
            <TableCell className="text-right text-muted-foreground tabular-nums">{formatMoney(p.cost_paisa)}</TableCell>
            <TableCell className="text-right font-medium tabular-nums">{formatMoney(p.price_paisa)}</TableCell>
            <TableCell className="text-right"><StockBadge qty={p.stock_qty} reorderLevel={p.reorder_level} /></TableCell>
            <TableCell className="py-1.5">
              <div className="flex justify-end gap-1">
                <AdjustStock product={p} />
                <EditProduct product={p} categories={categories} />
                <Button variant="ghost" size="sm" disabled={isPending} aria-label={`${p.is_active ? 'Archive' : 'Restore'} ${p.name}`}
                  onClick={() => startTransition(async () => { await toggleProductStatus(p.id, !p.is_active); })}>
                  {p.is_active ? 'Archive' : 'Restore'}
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
