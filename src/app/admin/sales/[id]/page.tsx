import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { Panel } from '@/components/panel';
import { PrintButton } from '@/components/print-button';
import { Receipt } from '@/components/receipt';
import { SaleStatus } from '@/components/status-badge';
import { formatDateTime } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { loadReceipt } from '@/lib/receipt';
import { createClient } from '@/lib/supabase/server';
import { ReverseSale } from './reverse-sale';

export default async function SalePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const sale = await loadReceipt(supabase, id);
  if (!sale) notFound();
  const { data: cost } = await supabase.rpc('sale_cost', { p_sale_id: id });
  const profit = sale.subtotal_paisa - sale.discount_paisa - Number(cost ?? 0);

  const facts: [string, React.ReactNode][] = [
    ['Status', <SaleStatus key="s" status={sale.status} credit={sale.paid_paisa < sale.total_paisa} />],
    ['Date', formatDateTime(sale.created_at)],
    ['Cashier', sale.cashier_name],
    ['Customer', sale.customer
      ? <Link key="c" href={`/admin/customers/${sale.customer.id}`} className="text-primary underline-offset-4 hover:underline">{sale.customer.name}</Link>
      : 'Walk-in'],
    ['Total', formatMoney(sale.total_paisa)],
    ['Paid at sale', formatMoney(sale.paid_paisa)],
    ['Cost of goods', formatMoney(Number(cost ?? 0))],
    ['Gross profit', formatMoney(profit)],
  ];
  if (sale.reversed_at) facts.push(['Reversed', formatDateTime(sale.reversed_at)], ['Reason', sale.reversal_reason]);

  return (
    <>
      <PageHeader title={sale.invoice_no} back={{ href: '/admin/sales', label: 'Sales' }}>
        {sale.status === 'completed' && <ReverseSale id={sale.id} invoiceNo={sale.invoice_no} />}
        <PrintButton label="Print receipt" variant="default" />
      </PageHeader>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_24rem]">
        <Panel title="Details">
          <dl className="divide-y">
            {facts.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <div className="receipt-edge rounded-t-xl border border-b-0 bg-card p-6"><Receipt sale={sale} /></div>
      </div>
    </>
  );
}
