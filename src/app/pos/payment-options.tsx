'use client';

import { cn } from 'cn';
import { Input } from '@/components/ui/input';
import { quickCash } from '@/lib/cart';
import { formatMoney, rupeesToPaisa } from '@/lib/money';
import type { PayMethod } from './types';

const METHODS: { key: PayMethod; label: string }[] = [
  { key: 'cash', label: 'Cash' }, { key: 'card', label: 'Card' }, { key: 'online', label: 'Online' }, { key: 'credit', label: 'Credit' },
];

interface PaymentOptionsProps {
  method: PayMethod;
  onMethod: (method: PayMethod) => void;
  received: string;
  onReceived: (rupees: string) => void;
  total: number;
  currency: string;
}

export function PaymentOptions({ method, onMethod, received, onReceived, total, currency }: PaymentOptionsProps) {
  const change = rupeesToPaisa(received) - total;
  return (
    <div className="space-y-3">
      <div role="group" aria-label="Payment method" className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
        {METHODS.map((m) => (
          <button key={m.key} type="button" aria-pressed={method === m.key} onClick={() => onMethod(m.key)}
            className={cn('h-10 rounded-md text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring',
              method === m.key ? 'bg-primary font-medium text-primary-foreground' : 'hover:bg-accent')}>{m.label}</button>
        ))}
      </div>
      {(method === 'cash' || method === 'credit') && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <label htmlFor="received" className="flex-1 text-sm text-muted-foreground">{method === 'cash' ? 'Cash received' : 'Paid now (optional)'}</label>
            <Input id="received" type="number" inputMode="decimal" min="0" step="0.01" value={received} placeholder={method === 'cash' ? 'Exact' : '0'}
              onChange={(e) => onReceived(e.target.value)} className="h-11 w-32 text-right text-base tabular-nums" />
          </div>
          {method === 'cash' && total > 0 && (
            <div className="flex gap-2">
              {quickCash(total).map((n) => (
                <button key={n} type="button" onClick={() => onReceived(String(n))}
                  className="h-10 flex-1 rounded-lg border border-input text-sm tabular-nums transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-ring">{n.toLocaleString('en-US')}</button>
              ))}
            </div>
          )}
          {method === 'cash' && total > 0 && received !== '' && change >= 0 && (
            <p className="flex justify-between rounded-lg bg-success/8 px-3 py-2 font-semibold text-success"><span>Give change</span><span className="tabular-nums">{formatMoney(change, currency)}</span></p>
          )}
        </div>
      )}
    </div>
  );
}
