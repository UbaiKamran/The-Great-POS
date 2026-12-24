'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { FormError } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cartTotals } from '@/lib/cart';
import { formatMoney, rupeesToPaisa } from '@/lib/money';
import type { ReceiptData } from '@/lib/receipt';
import { checkoutSale, type CheckoutPayload } from './actions';
import { BillLines } from './bill-lines';
import { CustomerPicker } from './customer-picker';
import { PaymentOptions } from './payment-options';
import type { CartLine, PayMethod, PosCustomer, PosProduct } from './types';

interface BillPanelProps {
  lines: CartLine[];
  customers: PosCustomer[];
  currency: string;
  taxRateBps: number;
  isAdmin: boolean;
  onQty: (product: PosProduct, qty: number) => void;
  onClear: () => void;
  onSold: (receipt: ReceiptData | null) => void;
}

export function BillPanel({ lines, customers, currency, taxRateBps, isAdmin, onQty, onClear, onSold }: BillPanelProps) {
  const [customer, setCustomer] = useState<PosCustomer | null>(null);
  const [discount, setDiscount] = useState('');
  const [method, setMethod] = useState<PayMethod>('cash');
  const [received, setReceived] = useState('');
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const attempt = useRef<{ bill: string; key: string } | null>(null);

  const discountPaisa = Math.max(0, rupeesToPaisa(discount));
  const { subtotal, tax, total, maxDiscount } = cartTotals(lines, discountPaisa, taxRateBps, isAdmin);
  const receivedPaisa = received.trim() === '' ? null : Math.max(0, rupeesToPaisa(received));
  const money = (paisa: number) => formatMoney(paisa, currency);

  let problem: string | undefined;
  if (discountPaisa > maxDiscount) problem = isAdmin ? 'The discount is more than the bill.' : `You can give up to ${money(maxDiscount)} off this bill.`;
  else if (method === 'credit' && !customer) problem = 'Choose a customer to sell on credit.';
  else if (method === 'cash' && receivedPaisa !== null && receivedPaisa < total) problem = `${money(total - receivedPaisa)} short. Use Credit to add the rest to an account.`;

  const canCharge = lines.length > 0 && !problem && !isPending;

  const charge = useCallback(() => {
    if (!canCharge) return;
    const bill: Omit<CheckoutPayload, 'idempotency_key'> = {
      items: lines.map((l) => ({ product_id: l.product.id, qty: l.qty })),
      method, discount_paisa: discountPaisa, tendered_paisa: receivedPaisa, customer_id: customer?.id ?? null,
    };
    // Retrying the same bill reuses its key, so a lost connection cannot charge twice.
    const signature = JSON.stringify(bill);
    if (attempt.current?.bill !== signature) attempt.current = { bill: signature, key: crypto.randomUUID() };
    const idempotency_key = attempt.current.key;
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await checkoutSale({ ...bill, idempotency_key });
        if ('error' in result) setError(result.error);
        else onSold(result.receipt);
      } catch {
        setError('No answer from the server. Press the button again; the bill will not be charged twice.');
      }
    });
  }, [canCharge, lines, method, discountPaisa, receivedPaisa, customer, onSold]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key !== 'F9') return;
      e.preventDefault();
      charge();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [charge]);

  return (
    <section aria-label="Current bill" className="flex flex-col border-t bg-card lg:min-h-0 lg:border-t-0 lg:border-l">
      <header className="flex h-14 shrink-0 items-center justify-between border-b px-4">
        <h1 className="text-lg font-semibold">Current bill</h1>
        {lines.length > 0 && <Button variant="ghost" size="sm" onClick={onClear} disabled={isPending}>Clear</Button>}
      </header>
      <div className="flex-1 lg:min-h-32 lg:overflow-y-auto"><BillLines lines={lines} currency={currency} onQty={onQty} /></div>
      <div className="space-y-3 border-t px-4 py-4">
        <CustomerPicker customers={customers} value={customer} onChange={setCustomer} />
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="tabular-nums">{money(subtotal)}</dd></div>
          <div className="flex items-center justify-between">
            <dt><label htmlFor="discount" className="text-muted-foreground">Discount ({currency})</label></dt>
            <dd><Input id="discount" type="number" inputMode="decimal" min="0" step="0.01" placeholder="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className="h-9 w-28 text-right tabular-nums" /></dd>
          </div>
          {taxRateBps > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Sales tax ({taxRateBps / 100}%)</dt><dd className="tabular-nums">{money(tax)}</dd></div>}
          <div className="flex items-baseline justify-between border-t border-dashed border-input pt-2">
            <dt className="text-base font-semibold">Total</dt><dd className="text-3xl font-semibold tracking-tight tabular-nums">{money(total)}</dd>
          </div>
        </dl>
        <PaymentOptions method={method} onMethod={(m) => { setMethod(m); setReceived(''); }} received={received} onReceived={setReceived} total={total} currency={currency} />
        <FormError message={error} />
        {lines.length > 0 && problem && <p className="text-sm text-warning">{problem}</p>}
        <Button variant="cta" className="h-14 w-full text-lg" disabled={!canCharge} onClick={charge}>
          {isPending ? 'Saving…' : method === 'credit' ? 'Sell on credit (F9)' : 'Take payment (F9)'}
        </Button>
      </div>
    </section>
  );
}
