import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { SaleStatus } from '@/components/status-badge';
import { formatDate, formatTime } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import type { SaleRow } from '@/lib/reports';

export const METHOD_LABELS: Record<string, string> = { cash: 'Cash', card: 'Card', online: 'Online', credit: 'Credit' };

export function SalesTable({ rows, basePath }: { rows: SaleRow[]; basePath: string }) {
  if (rows.length === 0) {
    return <p className="border-t px-5 py-12 text-center text-sm text-muted-foreground">No sales found.</p>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Cashier</TableHead>
          <TableHead>Payment</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((s) => (
          <TableRow key={s.id}>
            <TableCell>
              <Link href={`${basePath}/${s.id}`} className="font-medium text-primary underline-offset-4 hover:underline">{s.invoice_no}</Link>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {formatDate(s.created_at)} <span className="ml-1">{formatTime(s.created_at)}</span>
            </TableCell>
            <TableCell>{s.customer_name ?? <span className="text-muted-foreground">Walk-in</span>}</TableCell>
            <TableCell>{s.cashier_name}</TableCell>
            <TableCell>{s.paid_paisa === 0 && s.total_paisa > 0 ? 'Credit' : METHOD_LABELS[s.payment_method]}</TableCell>
            <TableCell><SaleStatus status={s.status} credit={s.paid_paisa < s.total_paisa} /></TableCell>
            <TableCell className="text-right font-medium tabular-nums">{formatMoney(s.total_paisa)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
