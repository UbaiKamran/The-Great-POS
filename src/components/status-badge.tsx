import { cn } from 'cn';

const STYLES = {
  good: 'border-success/30 bg-success/8 text-success',
  warn: 'border-warning/30 bg-warning/8 text-warning',
  bad: 'border-destructive/30 bg-destructive/8 text-destructive',
  neutral: 'border-border bg-muted text-muted-foreground',
};

export function StatusBadge({ tone, children }: { tone: keyof typeof STYLES; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex h-6 items-center rounded-md border px-2 text-xs font-medium whitespace-nowrap', STYLES[tone])}>
      {children}
    </span>
  );
}

export function SaleStatus({ status, credit }: { status: string; credit: boolean }) {
  if (status === 'voided') return <StatusBadge tone="neutral">Voided</StatusBadge>;
  if (status === 'refunded') return <StatusBadge tone="bad">Refunded</StatusBadge>;
  return credit ? <StatusBadge tone="warn">On credit</StatusBadge> : <StatusBadge tone="good">Paid</StatusBadge>;
}

export function StockBadge({ qty, reorderLevel }: { qty: number; reorderLevel: number }) {
  if (qty <= 0) return <StatusBadge tone="bad">Out of stock</StatusBadge>;
  if (qty <= reorderLevel) return <StatusBadge tone="warn">Low: {qty} left</StatusBadge>;
  return <span className="text-sm tabular-nums">{qty}</span>;
}

export function PurchaseStatus({ status, due }: { status: string; due: number }) {
  if (status === 'cancelled') return <StatusBadge tone="neutral">Cancelled</StatusBadge>;
  return due > 0 ? <StatusBadge tone="warn">Part on account</StatusBadge> : <StatusBadge tone="good">Paid</StatusBadge>;
}
