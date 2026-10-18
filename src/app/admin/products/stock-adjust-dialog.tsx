'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { adjustProductStock } from './actions';
import { ProductItem } from './product-dialog';
import { X, AlertCircle, ArrowUpRight, ArrowDownRight, Package } from 'lucide-react';

interface StockAdjustDialogProps {
  product: ProductItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export function StockAdjustDialog({
  product,
  isOpen,
  onClose,
}: StockAdjustDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [direction, setDirection] = useState<'add' | 'remove'>('add');
  const [qty, setQty] = useState<number>(1);
  const [reason, setReason] = useState<string>('Supplier Delivery');

  if (!isOpen || !product) return null;

  const signedChange = direction === 'add' ? qty : -qty;
  const resultingStock = product.stock_qty + signedChange;
  const isInvalidStock = resultingStock < 0;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!product) return;
    if (isInvalidStock) {
      setFormError('Stock cannot drop below zero.');
      return;
    }
    if (qty <= 0) {
      setFormError('Quantity must be greater than zero.');
      return;
    }
    if (!reason.trim()) {
      setFormError('Reason is required.');
      return;
    }

    setFormError(null);
    const formData = new FormData();
    formData.append('product_id', product.id);
    formData.append('change_qty', signedChange.toString());
    formData.append('reason', reason.trim());

    startTransition(async () => {
      const result = await adjustProductStock(formData);
      if (result?.error) {
        setFormError(result.error);
      } else {
        onClose();
      }
    });
  }

  const commonReasons =
    direction === 'add'
      ? ['Supplier Delivery', 'Restock / Purchase', 'Audit Surplus', 'Customer Return']
      : ['Damaged Goods', 'Expired Stock', 'Physical Audit Correction', 'Internal Store Use'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <Card className="w-full max-w-md border-primary/20 shadow-xl">
        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="text-lg">Adjust Stock Quantity</CardTitle>
            <CardDescription>
              Record an audited stock movement for{' '}
              <strong className="text-foreground">{product.name}</strong>
            </CardDescription>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} disabled={isPending}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {formError && (
              <div className="flex items-center gap-2 rounded-md bg-destructive/15 p-3 text-sm font-medium text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-1">
              <button
                type="button"
                onClick={() => {
                  setDirection('add');
                  setReason('Supplier Delivery');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-all ${
                  direction === 'add'
                    ? 'bg-background text-emerald-600 shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                Restock (+ Add)
              </button>
              <button
                type="button"
                onClick={() => {
                  setDirection('remove');
                  setReason('Damaged Goods');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-all ${
                  direction === 'remove'
                    ? 'bg-background text-destructive shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <ArrowDownRight className="h-3.5 w-3.5" />
                Deduct (- Remove)
              </button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="qty">Adjustment Units</Label>
              <Input
                id="qty"
                type="number"
                min="1"
                step="1"
                value={qty || ''}
                onChange={(e) => setQty(Math.max(1, parseInt(e.target.value, 10) || 0))}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">Reason / Audit Note</Label>
              <Input
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for adjustment"
                required
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {commonReasons.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReason(r)}
                    className="rounded-md border bg-background px-2 py-0.5 text-[11px] text-muted-foreground hover:border-primary/50 hover:text-foreground"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border bg-muted/30 p-3 space-y-1 text-sm">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Current Stock:</span>
                <span className="font-semibold text-foreground">{product.stock_qty} units</span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Adjustment:</span>
                <span
                  className={`font-semibold ${
                    signedChange > 0 ? 'text-emerald-600' : 'text-destructive'
                  }`}
                >
                  {signedChange > 0 ? `+${signedChange}` : signedChange} units
                </span>
              </div>
              <div className="flex justify-between border-t pt-1 font-medium">
                <span>Projected Stock:</span>
                <span
                  className={`font-bold ${
                    isInvalidStock ? 'text-destructive' : 'text-foreground'
                  }`}
                >
                  {resultingStock} units
                </span>
              </div>
              {isInvalidStock && (
                <p className="text-xs text-destructive font-medium pt-1">
                  Stock cannot drop below zero. Please adjust the deduction quantity.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isPending || isInvalidStock || qty <= 0}
                className={direction === 'remove' ? 'bg-destructive hover:bg-destructive/90 text-destructive-foreground' : ''}
              >
                {isPending ? 'Updating...' : direction === 'add' ? 'Confirm Restock' : 'Confirm Deduction'}
              </Button>
            </div>
          </CardContent>
        </form>
      </Card>
    </div>
  );
}
