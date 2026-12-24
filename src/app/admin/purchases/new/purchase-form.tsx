'use client';

import { useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Field, FormError, SelectField } from '@/components/form-fields';
import { Panel } from '@/components/panel';
import { ProductSearch } from '@/components/product-search';
import { Button } from '@/components/ui/button';
import { formatMoney, paisaToRupees, rupeesToPaisa } from '@/lib/money';
import { createPurchase } from '../actions';
import { PurchaseLines, type PurchaseLine } from './purchase-lines';

export interface PurchaseProduct {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  cost_paisa: number;
  stock_qty: number;
}

interface PurchaseFormProps {
  suppliers: { id: string; name: string }[];
  products: PurchaseProduct[];
  initialProductId?: string;
}

const toLine = (product: PurchaseProduct): PurchaseLine => ({ product, qty: '1', cost: paisaToRupees(product.cost_paisa) });

export function PurchaseForm({ suppliers, products, initialProductId }: PurchaseFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [lines, setLines] = useState<PurchaseLine[]>(() => products.filter((p) => p.id === initialProductId).map(toLine));
  const [discount, setDiscount] = useState('0');
  const [paid, setPaid] = useState<string | null>(null); // null follows the total
  const [error, setError] = useState<string>();
  const key = useRef<string | null>(null);

  const subtotal = lines.reduce((sum, l) => sum + (Number(l.qty) || 0) * rupeesToPaisa(l.cost), 0);
  const total = Math.max(0, subtotal - rupeesToPaisa(discount));
  const paidPaisa = paid === null ? total : rupeesToPaisa(paid);

  function add(product: PurchaseProduct) {
    setLines((prev) => prev.some((l) => l.product.id === product.id)
      ? prev.map((l) => (l.product.id === product.id ? { ...l, qty: String((Number(l.qty) || 0) + 1) } : l))
      : [...prev, toLine(product)]);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    key.current ??= crypto.randomUUID();
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await createPurchase({
          supplier_id: data.get('supplier_id'), bill_no: data.get('bill_no'), note: data.get('note'), method: data.get('method'),
          discount, paid: paidPaisa / 100, idempotency_key: key.current,
          items: lines.map((l) => ({ product_id: l.product.id, qty: l.qty, cost: l.cost })),
        });
        if (result.error) return setError(result.error);
        router.push(`/admin/purchases/${result.id}`);
      } catch {
        setError('Could not reach the server. Press save again; it will not be recorded twice.');
      }
    });
  }

  if (suppliers.length === 0) {
    return (
      <Panel>
        <p className="text-sm">Add a supplier first, then record what you bought from them.{' '}
          <Link href="/admin/suppliers" className="font-medium text-primary underline underline-offset-4">Go to suppliers</Link>
        </p>
      </Panel>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
      <Panel title="Items" flush>
        <div className="px-5 pb-4"><ProductSearch products={products} onPick={add} placeholder="Search or scan a product to add it" /></div>
        <PurchaseLines lines={lines} onChange={setLines} />
      </Panel>
      <Panel title="Bill">
        <div className="space-y-4">
          <FormError message={error} />
          <SelectField label="Supplier" name="supplier_id" required defaultValue="">
            <option value="" disabled>Choose a supplier</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </SelectField>
          <Field label="Supplier bill number (optional)" name="bill_no" maxLength={60} />
          <Field label="Discount (PKR)" name="discount" type="number" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Paid now (PKR)" name="paid" type="number" min="0" step="0.01" max={total / 100}
              value={paid ?? String(total / 100)} onChange={(e) => setPaid(e.target.value)} />
            <SelectField label="Method" name="method" defaultValue="cash">
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="online">Online</option>
            </SelectField>
          </div>
          <Field label="Note (optional)" name="note" maxLength={500} />
          <dl className="space-y-1 border-t border-dashed pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="tabular-nums">{formatMoney(subtotal)}</dd></div>
            <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(total)}</dd></div>
            {total > paidPaisa && <div className="flex justify-between text-warning"><dt>Left to pay</dt><dd className="tabular-nums">{formatMoney(total - paidPaisa)}</dd></div>}
          </dl>
          <Button type="submit" size="lg" className="w-full" disabled={isPending || lines.length === 0}>
            {isPending ? 'Saving…' : 'Save purchase'}
          </Button>
        </div>
      </Panel>
    </form>
  );
}
