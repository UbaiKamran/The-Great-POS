import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatMoney } from '@/lib/money';
import type { BreakdownRow } from '@/lib/reports';

export function ProductTable({ rows }: { rows: BreakdownRow[] }) {
  if (rows.length === 0) return <p className="px-5 pt-4 pb-8 text-sm text-muted-foreground">No sales in this period.</p>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead className="text-right">Sold</TableHead>
          <TableHead className="text-right">Sales</TableHead>
          <TableHead className="text-right">Profit</TableHead>
          <TableHead className="text-right">Margin</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((p) => (
          <TableRow key={p.name}>
            <TableCell className="font-medium">{p.name}</TableCell>
            <TableCell className="text-right tabular-nums">{p.qty.toLocaleString('en-US')}</TableCell>
            <TableCell className="text-right tabular-nums">{formatMoney(p.sales_paisa)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatMoney(p.profit_paisa ?? 0)}</TableCell>
            <TableCell className="text-right tabular-nums">{p.sales_paisa ? (((p.profit_paisa ?? 0) / p.sales_paisa) * 100).toFixed(1) : '0.0'}%</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
