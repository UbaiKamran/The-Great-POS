import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { Panel } from '@/components/panel';
import { PrintButton } from '@/components/print-button';
import { PurchaseStatus } from '@/components/status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateTime } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { createClient } from '@/lib/supabase/server';
import { CancelPurchase } from './cancel-purchase';

interface Purchase {
  id: string; purchase_no: string; bill_no: string | null; note: string | null; created_at: string; status: string;
  subtotal_paisa: number; discount_paisa: number; total_paisa: number; paid_paisa: number;
  supplier: { id: string; name: string };
  items: { id: string; product_name: string; qty: number; unit_cost_paisa: number }[];
}

export default async function PurchasePage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data } = await supabase.from('purchases')
    .select('*, supplier:suppliers(id, name), items:purchase_items(id, product_name, qty, unit_cost_paisa)')
    .eq('id', (await params).id).maybeSingle();
  if (!data) notFound();
  const p = data as unknown as Purchase;
  const due = p.total_paisa - p.paid_paisa;
  const totals: [string, number][] = [['Subtotal', p.subtotal_paisa]];
  if (p.discount_paisa) totals.push(['Discount', -p.discount_paisa]);
  totals.push(['Total', p.total_paisa], ['Paid at purchase', p.paid_paisa]);
  if (due > 0) totals.push(['Added to supplier account', due]);

  return (
    <>
      <PageHeader title={p.purchase_no} back={{ href: '/admin/purchases', label: 'Purchases' }} description={formatDateTime(p.created_at)}>
        {p.status === 'received' && <CancelPurchase id={p.id} number={p.purchase_no} />}
        <PrintButton />
      </PageHeader>
      <Panel flush>
        <dl className="flex flex-wrap gap-x-10 gap-y-2 border-b px-5 py-4 text-sm">
          <div><dt className="text-muted-foreground">Supplier</dt><dd><Link href={`/admin/suppliers/${p.supplier.id}`} className="font-medium text-primary underline-offset-4 hover:underline">{p.supplier.name}</Link></dd></div>
          <div><dt className="text-muted-foreground">Supplier bill</dt><dd className="font-medium">{p.bill_no ?? '–'}</dd></div>
          <div><dt className="text-muted-foreground">Status</dt><dd><PurchaseStatus status={p.status} due={due} /></dd></div>
          {p.note && <div><dt className="text-muted-foreground">Note</dt><dd>{p.note}</dd></div>}
        </dl>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead className="text-right">Quantity</TableHead>
              <TableHead className="text-right">Cost each</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {p.items.map((i) => (
              <TableRow key={i.id}>
                <TableCell>{i.product_name}</TableCell>
                <TableCell className="text-right tabular-nums">{i.qty}</TableCell>
                <TableCell className="text-right tabular-nums">{formatMoney(i.unit_cost_paisa)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatMoney(i.qty * i.unit_cost_paisa)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <dl className="ml-auto w-full max-w-sm space-y-1.5 border-t px-5 py-4 text-sm">
          {totals.map(([label, paisa]) => (
            <div key={label} className={`flex justify-between ${label === 'Total' ? 'text-base font-semibold' : ''}`}><dt>{label}</dt><dd className="tabular-nums">{formatMoney(paisa)}</dd></div>
          ))}
        </dl>
      </Panel>
    </>
  );
}
