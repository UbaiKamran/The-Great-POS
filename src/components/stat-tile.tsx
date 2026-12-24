import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from 'cn';

interface StatTileProps {
  label: string;
  value: string;
  /** Current and earlier values; the change is worked out here. */
  compare?: { now: number; before: number; label: string };
  note?: string;
}

export function StatTile({ label, value, compare, note }: StatTileProps) {
  const change = compare && compare.before > 0 ? ((compare.now - compare.before) / compare.before) * 100 : null;
  const up = change !== null && change >= 0;
  const Arrow = up ? ArrowUpRight : ArrowDownRight;
  return (
    <div className="min-w-0 bg-card px-5 py-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-2xl font-semibold tracking-tight tabular-nums" title={value}>{value}</p>
      {change !== null && (
        <p className="mt-1 flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
          <span className={cn('inline-flex items-center gap-0.5 font-medium', up ? 'text-success' : 'text-destructive')}>
            <Arrow className="size-3.5" aria-hidden="true" />
            {up ? '+' : '−'}{Math.abs(change).toFixed(1)}%
          </span>
          vs {compare?.label}
        </p>
      )}
      {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

/** Tiles share hairline dividers instead of floating as separate cards. */
export function StatRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 xl:grid-cols-4">
      {children}
    </div>
  );
}
