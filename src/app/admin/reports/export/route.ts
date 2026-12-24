import type { NextRequest } from 'next/server';
import { getStaff } from '@/lib/auth';
import { csvResponse, toCsv } from '@/lib/csv';
import { bucketFor } from '@/lib/ranges';
import { getSeries } from '@/lib/reports';
import { reportPeriod } from '../period';

export async function GET(request: NextRequest) {
  const staff = await getStaff();
  if (staff?.role !== 'admin') return new Response('Forbidden', { status: 403 });

  const { from, to } = reportPeriod(Object.fromEntries(request.nextUrl.searchParams));
  const series = await getSeries(from, to, bucketFor(from, to));
  const csv = toCsv(
    ['Period', 'Bills', 'Sales', 'Gross profit', 'Purchases'],
    series.map((p) => [p.label, p.orders, p.sales_paisa / 100, p.profit_paisa / 100, p.purchases_paisa / 100])
  );
  return csvResponse(csv, `report-${from}-to-${to}.csv`);
}
