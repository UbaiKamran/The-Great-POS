'use client';

import { Minus, Plus, Trash2 } from 'lucide-react';
import { formatMoney } from '@/lib/money';
import type { CartLine, PosProduct } from './types';

const STEP_BUTTON = 'grid size-11 place-items-center transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:opacity-40';

interface BillLinesProps {
  lines: CartLine[];
  currency: string;
  onQty: (product: PosProduct, qty: number) => void;
}

export function BillLines({ lines, currency, onQty }: BillLinesProps) {
  if (lines.length === 0) return <p className="px-6 py-12 text-center text-sm text-muted-foreground">Tap a product or scan a barcode to start a bill.</p>;
  return (
    <ul className="divide-y divide-dashed">
      {lines.map(({ product: p, qty }) => (
        <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" title={p.name}>{p.name}</p>
            <p className="text-sm text-muted-foreground tabular-nums">{formatMoney(p.price_paisa * qty, currency)}</p>
          </div>
          <div className="flex items-center rounded-lg border border-input">
            <button type="button" className={STEP_BUTTON} aria-label={qty === 1 ? `Remove ${p.name}` : `One less ${p.name}`} onClick={() => onQty(p, qty - 1)}>
              {qty === 1 ? <Trash2 className="size-4 text-destructive" aria-hidden="true" /> : <Minus className="size-4" aria-hidden="true" />}
            </button>
            <input type="number" min="1" max={p.stock_qty} value={qty} aria-label={`Quantity of ${p.name}`} onFocus={(e) => e.target.select()}
              onChange={(e) => { const n = Math.floor(Number(e.target.value)); if (n >= 1) onQty(p, n); }}
              className="h-11 w-11 [appearance:textfield] bg-transparent text-center text-sm font-semibold tabular-nums outline-none focus-visible:bg-muted [&::-webkit-inner-spin-button]:appearance-none" />
            <button type="button" className={STEP_BUTTON} aria-label={`One more ${p.name}`} disabled={qty >= p.stock_qty} onClick={() => onQty(p, qty + 1)}>
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
