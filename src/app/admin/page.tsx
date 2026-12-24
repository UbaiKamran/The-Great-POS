import Link from 'next/link';
import { BarList } from '@/components/bar-list';
import { MoneyChart } from '@/components/charts/money-chart';
import { PageHeader } from '@/components/page-header';
import { Panel } from '@/components/panel';
import { METHOD_LABELS, SalesTable } from '@/components/sales-table';
import { SegmentedLinks } from '@/components/segmented-links';
import { StatRow, StatTile } from '@/components/stat-tile';
import { requireAdmin } from '@/lib/auth';
import { today } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { RANGE_OPTIONS, isRangeKey, resolveRange } from '@/lib/ranges';
import { getBreakdown, getSeries, getShopPosition, getSummary, grossProfit, listSales } from '@/lib/reports';
import { LowStock } from './low-stock';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const staff = await requireAdmin();
  const { range: param } = await searchParams;
  const key = isRangeKey(param) ? param : '30d';
  const range = resolveRange(key);
  const year = Number(today().slice(0, 4));

  const [now, before, series, breakdown, position, recent, twoYears] = await Promise.all([
    getSummary(range.from, range.to),
    range.previous ? getSummary(range.previous.from, range.previous.to) : null,
    getSeries(range.from, range.to, range.bucket),
    getBreakdown(range.from, range.to),
    getShopPosition(),
    listSales({}, 8),
    getSeries(`${year - 1}-01-01`, `${year}-12-31`, 'month'),
  ]);

  const compare = (pick: (s: typeof now) => number) =>
    before && range.previous ? { now: pick(now), before: pick(before), label: range.previous.label } : undefined;
  const average = (s: typeof now) => (s.orders ? Math.round(s.sales_paisa / s.orders / 100) * 100 : 0);
  const yearly = MONTHS.map((label, i) => ({
    label, last: twoYears[i]?.sales_paisa ?? 0, current: twoYears[i + 12]?.sales_paisa ?? 0,
  }));

  return (
    <>
      <PageHeader title="Dashboard" description={`Signed in as ${staff.fullName}`}>
        <SegmentedLinks label="Period" active={key}
          options={RANGE_OPTIONS.map((o) => ({ ...o, href: `/admin?range=${o.key}` }))} />
      </PageHeader>

      <div className="space-y-6">
        <StatRow>
          <StatTile label="Sales" value={formatMoney(now.sales_paisa)} compare={compare((s) => s.sales_paisa)} />
          <StatTile label="Gross profit" value={formatMoney(grossProfit(now))} compare={compare(grossProfit)} />
          <StatTile label="Bills" value={now.orders.toLocaleString('en-US')} compare={compare((s) => s.orders)} />
          <StatTile label="Average bill" value={formatMoney(average(now))} compare={compare(average)} />
        </StatRow>

        <Panel title="Sales and profit">
          <MoneyChart label="Sales and gross profit over the selected period" data={series.map((p) => ({ ...p }))}
            series={[
              { key: 'sales_paisa', name: 'Sales', color: 'var(--chart-1)' },
              { key: 'profit_paisa', name: 'Gross profit', color: 'var(--chart-2)', type: 'line' },
            ]} />
        </Panel>

        <StatRow>
          <StatTile label="Customers owe you" value={formatMoney(position.receivable_paisa)} note="Unpaid credit sales" />
          <StatTile label="You owe suppliers" value={formatMoney(position.payable_paisa)} note="Unpaid purchases" />
          <StatTile label="Stock value" value={formatMoney(position.stock_cost_paisa)} note="At cost price" />
          <StatTile label="Items to reorder" value={String(position.low_count)} note={`Of ${position.product_count} products on sale`} />
        </StatRow>

        <div className="grid gap-6 lg:grid-cols-3">
          <Panel title="Best sellers" className="lg:col-span-2">
            <BarList items={breakdown.products.slice(0, 7).map((p) => ({ name: p.name, paisa: p.sales_paisa, detail: `${p.qty} sold` }))} />
          </Panel>
          <Panel title="How people paid">
            <BarList items={breakdown.payments.map((p) => ({ name: METHOD_LABELS[p.name], paisa: p.sales_paisa, detail: `${p.qty} ${p.qty === 1 ? 'bill' : 'bills'}` }))} />
          </Panel>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Panel title={`${year} compared with ${year - 1}`} className="lg:col-span-2">
            <MoneyChart label={`Monthly sales, ${year} compared with ${year - 1}`} data={yearly} height={256}
              series={[
                { key: 'last', name: String(year - 1), color: 'var(--chart-3)' },
                { key: 'current', name: String(year), color: 'var(--chart-1)' },
              ]} />
          </Panel>
          <LowStock items={position.low_stock} />
        </div>

        <Panel title="Latest sales" flush
          action={<Link href="/admin/sales" className="text-sm font-medium text-primary underline-offset-4 hover:underline">All sales</Link>}>
          <SalesTable rows={recent.rows} basePath="/admin/sales" />
        </Panel>
      </div>
    </>
  );
}
