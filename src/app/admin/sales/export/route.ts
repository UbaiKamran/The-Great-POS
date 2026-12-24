import type { NextRequest } from 'next/server';
import { getStaff } from '@/lib/auth';
import { csvResponse, toCsv } from '@/lib/csv';
import { formatDate, formatTime, today } from '@/lib/dates';
import { listSales } from '@/lib/reports';
import { parseSalesFilter } from '../filters';

/** Exports the filtered list, newest first, up to 10,000 bills. */
export async function GET(request: NextRequest) {
  const staff = await getStaff();
  if (staff?.role !== 'admin') return new Response('Forbidden', { status: 403 });

  const filter = parseSalesFilter(Object.fromEntries(request.nextUrl.searchParams));
  const { rows } = await listSales(filter, 10_000);
  const csv = toCsv(
    ['Invoice', 'Date', 'Time', 'Customer', 'Cashier', 'Payment', 'Status', 'Subtotal', 'Discount', 'Tax', 'Total', 'Paid at sale'],
    rows.map((s) => [
      s.invoice_no, formatDate(s.created_at), formatTime(s.created_at), s.customer_name ?? 'Walk-in', s.cashier_name,
      s.payment_method, s.status, s.subtotal_paisa / 100, s.discount_paisa / 100, s.tax_paisa / 100, s.total_paisa / 100, s.paid_paisa / 100,
    ])
  );
  return csvResponse(csv, `sales-${today()}.csv`);
}
