import { PageHeader } from '@/components/page-header';
import { Pagination, pageNumber } from '@/components/pagination';
import { Panel } from '@/components/panel';
import { SalesTable } from '@/components/sales-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requireStaff } from '@/lib/auth';
import { parseDay, today } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { listSales } from '@/lib/reports';

const PAGE_SIZE = 25;

export default async function MySalesPage({ searchParams }: { searchParams: Promise<{ day?: string; page?: string }> }) {
  const staff = await requireStaff();
  const params = await searchParams;
  const day = parseDay(params.day) ?? today();
  const page = pageNumber(params.page);
  const sales = await listSales({ from: day, to: day, cashier: staff.id }, PAGE_SIZE, (page - 1) * PAGE_SIZE);
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8">
      <PageHeader title="My sales" description={`${sales.completed_count} bills, ${formatMoney(sales.total_paisa)}`}>
        <form className="flex gap-2">
          <Input type="date" name="day" defaultValue={day} max={today()} aria-label="Day" />
          <Button type="submit" variant="outline">Show</Button>
        </form>
      </PageHeader>
      <Panel flush>
        <SalesTable rows={sales.rows} basePath="/pos/sales" />
        <Pagination page={page} pageSize={PAGE_SIZE} count={sales.count} params={{ day }} noun="sales" />
      </Panel>
    </main>
  );
}
