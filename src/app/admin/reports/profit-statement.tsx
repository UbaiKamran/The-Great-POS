import { cn } from 'cn';
import { Panel } from '@/components/panel';
import { formatMoney } from '@/lib/money';
import { grossProfit, type Summary } from '@/lib/reports';

export function ProfitStatement({ s }: { s: Summary }) {
  const gross = grossProfit(s);
  const net = gross - s.expenses_paisa;
  const revenue = s.gross_paisa - s.discount_paisa;
  const rows: { label: string; paisa: number; total?: boolean }[] = [
    { label: 'Goods sold', paisa: s.gross_paisa },
    { label: 'Discounts', paisa: -s.discount_paisa },
    { label: 'Net sales', paisa: revenue, total: true },
    { label: 'Cost of goods sold', paisa: -s.cogs_paisa },
    { label: 'Gross profit', paisa: gross, total: true },
    { label: 'Expenses', paisa: -s.expenses_paisa },
  ];
  return (
    <Panel title="Profit and loss">
      <dl className="text-sm">
        {rows.map((r) => (
          <div key={r.label} className={cn('flex justify-between gap-4 py-2', r.total && 'border-t border-dashed font-semibold')}>
            <dt>{r.label}</dt><dd className="tabular-nums">{formatMoney(r.paisa)}</dd>
          </div>
        ))}
        <div className="mt-1 flex items-baseline justify-between gap-4 border-t-2 border-foreground pt-3 text-lg font-semibold">
          <dt>{net < 0 ? 'Net loss' : 'Net profit'}</dt>
          <dd className={cn('tabular-nums', net < 0 && 'text-destructive')}>{formatMoney(net)}</dd>
        </div>
      </dl>
      <dl className="mt-4 space-y-1 border-t pt-3 text-xs text-muted-foreground">
        <div className="flex justify-between"><dt>Profit on sales</dt><dd className="tabular-nums">{revenue ? ((gross / revenue) * 100).toFixed(1) : '0.0'}%</dd></div>
        <div className="flex justify-between"><dt>Sales tax collected</dt><dd className="tabular-nums">{formatMoney(s.tax_paisa)}</dd></div>
        <div className="flex justify-between"><dt>Refunded or voided ({s.returns})</dt><dd className="tabular-nums">{formatMoney(s.returns_paisa)}</dd></div>
        <div className="flex justify-between"><dt>Bills / items sold</dt><dd className="tabular-nums">{s.orders.toLocaleString('en-US')} / {s.items.toLocaleString('en-US')}</dd></div>
      </dl>
    </Panel>
  );
}
