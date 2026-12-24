import { Download } from 'lucide-react';
import { BarList } from '@/components/bar-list';
import { MoneyChart } from '@/components/charts/money-chart';
import { PageHeader } from '@/components/page-header';
import { queryString } from '@/components/pagination';
import { Panel } from '@/components/panel';
import { PrintButton } from '@/components/print-button';
import { METHOD_LABELS } from '@/components/sales-table';
import { SegmentedLinks } from '@/components/segmented-links';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDate } from '@/lib/dates';
import { bucketFor } from '@/lib/ranges';
import { getBreakdown, getSeries, getSummary } from '@/lib/reports';
import { reportPeriod, reportPresets, type ReportParams } from './period';
import { ProductTable } from './product-table';
import { ProfitStatement } from './profit-statement';

export default async function ReportsPage({ searchParams }: { searchParams: Promise<ReportParams> }) {
  const { from, to } = reportPeriod(await searchParams);
  const [summary, series, breakdown] = await Promise.all([
    getSummary(from, to), getSeries(from, to, bucketFor(from, to)), getBreakdown(from, to),
  ]);
  const presets = reportPresets();
  const active = presets.find((p) => p.from === from && p.to === to)?.key;

  return (
    <>
      <PageHeader title="Reports" description={`${formatDate(from)} to ${formatDate(to)}`}>
        <a href={`/admin/reports/export${queryString({ from, to })}`} className={buttonVariants({ variant: 'outline' })}><Download aria-hidden="true" /> Export (CSV)</a>
        <PrintButton label="Print or save PDF" />
      </PageHeader>
      <div className="mb-6 flex flex-wrap items-center gap-3 print:hidden">
        <SegmentedLinks label="Report period" active={active}
          options={presets.map((p) => ({ key: p.key, label: p.label, href: `/admin/reports${queryString({ from: p.from, to: p.to })}` }))} />
        <form className="flex flex-wrap items-center gap-2">
          <Input type="date" name="from" defaultValue={from} key={`from-${from}`} aria-label="From date" className="w-40" />
          <Input type="date" name="to" defaultValue={to} key={`to-${to}`} aria-label="To date" className="w-40" />
          <Button type="submit" variant="outline">Show</Button>
        </form>
      </div>
      <div className="space-y-6">
        <div className="grid items-start gap-6 lg:grid-cols-[24rem_1fr]">
          <ProfitStatement s={summary} />
          <Panel title="Sales and purchases">
            <MoneyChart label="Sales and purchases over the report period" data={series.map((p) => ({ ...p }))} height={330}
              series={[
                { key: 'sales_paisa', name: 'Sales', color: 'var(--chart-1)' },
                { key: 'purchases_paisa', name: 'Purchases', color: 'var(--chart-2)' },
              ]} />
          </Panel>
        </div>
        <Panel title="Top 10 products" description="Before bill discounts and tax" flush><ProductTable rows={breakdown.products} /></Panel>
        <div className="grid gap-6 lg:grid-cols-3">
          <Panel title="By category">
            <BarList items={breakdown.categories.map((c) => ({ name: c.name, paisa: c.sales_paisa }))} />
          </Panel>
          <Panel title="By cashier">
            <BarList items={breakdown.cashiers.map((c) => ({ name: c.name, paisa: c.sales_paisa, detail: `${c.qty} ${c.qty === 1 ? 'bill' : 'bills'}` }))} />
          </Panel>
          <Panel title="By payment">
            <BarList items={breakdown.payments.map((p) => ({ name: METHOD_LABELS[p.name], paisa: p.sales_paisa, detail: `${p.qty} ${p.qty === 1 ? 'bill' : 'bills'}` }))} />
          </Panel>
        </div>
      </div>
    </>
  );
}
