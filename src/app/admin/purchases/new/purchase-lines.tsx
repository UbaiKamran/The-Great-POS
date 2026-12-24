'use client';

import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatMoney, rupeesToPaisa } from '@/lib/money';
import type { PurchaseProduct } from './purchase-form';

export interface PurchaseLine {
  product: PurchaseProduct;
  /** Kept as typed, so the field can be cleared while editing. */
  qty: string;
  cost: string;
}

export function PurchaseLines({ lines, onChange }: { lines: PurchaseLine[]; onChange: (lines: PurchaseLine[]) => void }) {
  if (lines.length === 0) {
    return <p className="border-t px-5 py-12 text-center text-sm text-muted-foreground">Nothing added yet. Search above to add the first item.</p>;
  }
  const update = (id: string, change: Partial<PurchaseLine>) =>
    onChange(lines.map((l) => (l.product.id === id ? { ...l, ...change } : l)));

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>Quantity</TableHead>
          <TableHead>Cost each (PKR)</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead><span className="sr-only">Remove</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.map((l) => (
          <TableRow key={l.product.id}>
            <TableCell className="whitespace-normal">
              <p className="font-medium">{l.product.name}</p>
              <p className="text-xs text-muted-foreground">{l.product.stock_qty} in stock</p>
            </TableCell>
            <TableCell>
              <Input type="number" min="1" step="1" required value={l.qty} aria-label={`Quantity of ${l.product.name}`} className="w-24"
                onChange={(e) => update(l.product.id, { qty: e.target.value })} />
            </TableCell>
            <TableCell>
              <Input type="number" min="0" step="0.01" required value={l.cost} aria-label={`Cost of ${l.product.name}`} className="w-28"
                onChange={(e) => update(l.product.id, { cost: e.target.value })} />
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatMoney((Number(l.qty) || 0) * rupeesToPaisa(l.cost))}</TableCell>
            <TableCell className="text-right">
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${l.product.name}`}
                onClick={() => onChange(lines.filter((x) => x.product.id !== l.product.id))}><Trash2 /></Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
