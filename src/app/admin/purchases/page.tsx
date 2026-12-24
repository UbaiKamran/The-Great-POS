import Link from 'next/link';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Pagination, pageNumber } from '@/components/pagination';
import { Panel } from '@/components/panel';
import { PurchaseStatus } from '@/components/status-badge';
import { buttonVariants, Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/form-fields';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate, parseDay } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { createClient } from '@/lib/supabase/server';

const PAGE_SIZE = 25;
type Params = { from?: string; to?: string; supplier?: string; page?: string };

interface PurchaseRow {
  id: string;
  purchase_no: string;
  bill_no: string | null;
  created_at: string;
  status: 'received' | 'cancelled';
  total_paisa: number;
  paid_paisa: number;
  supplier: { name: string };
}

export default async function PurchasesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const from = parseDay(params.from);
  const to = parseDay(params.to);
  const page = pageNumber(params.page);
  const supabase = await createClient();
  const { data: suppliers } = await supabase.from('suppliers').select('id, name').order('name');
  const supplier = suppliers?.find((s) => s.id === params.supplier)?.id;

  let query = supabase.from('purchases')
    .select('id, purchase_no, bill_no, created_at, status, total_paisa, paid_paisa, supplier:suppliers(name)', { count: 'exact' });
  if (from) query = query.gte('created_at', `${from}T00:00:00+05:00`);
  if (to) query = query.lte('created_at', `${to}T23:59:59.999+05:00`);
  if (supplier) query = query.eq('supplier_id', supplier);
  const { data, count, error } = await query.order('created_at', { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) throw new Error(error.message);
  const rows = data as unknown as PurchaseRow[];

  return (
    <>
      <PageHeader title="Purchases" description="Goods received from suppliers. Each one adds to your stock.">
        <Link href="/admin/purchases/new" className={buttonVariants()}><Plus aria-hidden="true" /> New purchase</Link>
      </PageHeader>
      <form className="mb-4 flex flex-wrap gap-2">
        <NativeSelect name="supplier" defaultValue={supplier ?? ''} aria-label="Supplier" className="sm:w-56">
          <option value="">All suppliers</option>
          {suppliers?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </NativeSelect>
        <Input name="from" type="date" defaultValue={from} aria-label="From date" className="w-40" />
        <Input name="to" type="date" defaultValue={to} aria-label="To date" className="w-40" />
        <Button type="submit" variant="outline">Filter</Button>
      </form>
      <Panel flush>
        {rows.length === 0 ? <p className="px-5 py-12 text-center text-sm text-muted-foreground">No purchases found.</p> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Purchase</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Supplier bill</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell><Link href={`/admin/purchases/${p.id}`} className="font-medium text-primary underline-offset-4 hover:underline">{p.purchase_no}</Link></TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(p.created_at)}</TableCell>
                  <TableCell>{p.supplier.name}</TableCell>
                  <TableCell>{p.bill_no ?? '–'}</TableCell>
                  <TableCell><PurchaseStatus status={p.status} due={p.total_paisa - p.paid_paisa} /></TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(p.paid_paisa)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatMoney(p.total_paisa)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} count={count ?? 0} params={{ from, to, supplier }} noun="purchases" />
      </Panel>
    </>
  );
}
