import Link from 'next/link';
import { Download } from 'lucide-react';
import { NativeSelect } from '@/components/form-fields';
import { PageHeader } from '@/components/page-header';
import { Pagination, pageNumber, queryString } from '@/components/pagination';
import { Panel } from '@/components/panel';
import { SalesTable } from '@/components/sales-table';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatMoney } from '@/lib/money';
import { listSales } from '@/lib/reports';
import { createClient } from '@/lib/supabase/server';
import { parseSalesFilter, type SalesParams } from './filters';

const PAGE_SIZE = 25;

export default async function SalesPage({ searchParams }: { searchParams: Promise<SalesParams> }) {
  const params = await searchParams;
  const filter = parseSalesFilter(params);
  const page = pageNumber(params.page);
  const supabase = await createClient();
  const [sales, { data: staff }] = await Promise.all([
    listSales(filter, PAGE_SIZE, (page - 1) * PAGE_SIZE),
    supabase.from('profiles').select('id, full_name').order('full_name'),
  ]);
  const query = { ...filter };
  const filtered = Object.values(query).some(Boolean);

  return (
    <>
      <PageHeader title="Sales" description="Every bill, with its payment and status.">
        <a href={`/admin/sales/export${queryString(query)}`} className={buttonVariants({ variant: 'outline' })}>
          <Download aria-hidden="true" /> Export to Excel (CSV)
        </a>
      </PageHeader>

      <form key={JSON.stringify(filter)} className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-[1.6fr_1fr_1fr_1fr_1fr_1fr_auto]">
        <Input name="search" defaultValue={filter.search} placeholder="Invoice, customer or phone" aria-label="Search sales" className="col-span-2 md:col-span-1" />
        <Input name="from" type="date" defaultValue={filter.from} aria-label="From date" />
        <Input name="to" type="date" defaultValue={filter.to} aria-label="To date" />
        <NativeSelect name="status" defaultValue={filter.status ?? ''} aria-label="Status">
          <option value="">Any status</option>
          <option value="completed">Completed</option>
          <option value="refunded">Refunded</option>
          <option value="voided">Voided</option>
        </NativeSelect>
        <NativeSelect name="method" defaultValue={filter.method ?? ''} aria-label="Payment">
          <option value="">Any payment</option>
          <option value="cash">Cash</option>
          <option value="card">Card</option>
          <option value="online">Online</option>
          <option value="credit">On credit</option>
        </NativeSelect>
        <NativeSelect name="cashier" defaultValue={filter.cashier ?? ''} aria-label="Cashier">
          <option value="">All staff</option>
          {staff?.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </NativeSelect>
        <div className="flex gap-2">
          <Button type="submit">Filter</Button>
          {filtered && <Link href="/admin/sales" className={buttonVariants({ variant: 'ghost' })}>Clear</Link>}
        </div>
      </form>

      <Panel flush>
        <dl className="flex flex-wrap gap-x-8 gap-y-1 border-b px-5 py-3 text-sm">
          <div className="flex gap-2"><dt className="text-muted-foreground">Completed bills</dt><dd className="font-medium tabular-nums">{sales.completed_count.toLocaleString('en-US')}</dd></div>
          <div className="flex gap-2"><dt className="text-muted-foreground">Total</dt><dd className="font-medium tabular-nums">{formatMoney(sales.total_paisa)}</dd></div>
          <div className="flex gap-2"><dt className="text-muted-foreground">Sold on credit</dt><dd className="font-medium tabular-nums">{formatMoney(sales.credit_paisa)}</dd></div>
        </dl>
        <SalesTable rows={sales.rows} basePath="/admin/sales" />
        <Pagination page={page} pageSize={PAGE_SIZE} count={sales.count} params={query} noun="sales" />
      </Panel>
    </>
  );
}
