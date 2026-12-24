import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { Pagination, pageNumber } from '@/components/pagination';
import { Panel } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateTime } from '@/lib/dates';
import { escapeLike } from '@/lib/search';
import { createClient } from '@/lib/supabase/server';

const PAGE_SIZE = 30;

interface Movement {
  id: string;
  change_qty: number;
  reason: string;
  created_at: string;
  product: { name: string };
  person: { full_name: string } | null;
  sale: { id: string; invoice_no: string } | null;
  purchase: { id: string; purchase_no: string } | null;
}

export default async function StockPage({ searchParams }: { searchParams: Promise<{ search?: string; page?: string }> }) {
  const params = await searchParams;
  const page = pageNumber(params.page);
  const search = params.search?.trim().slice(0, 100) || undefined;
  const supabase = await createClient();
  let query = supabase.from('stock_movements').select(
    `id, change_qty, reason, created_at, product:products!inner(name), person:profiles(full_name),
     sale:sales(id, invoice_no), purchase:purchases(id, purchase_no)`, { count: 'exact' });
  if (search) query = query.ilike('product.name', `%${escapeLike(search)}%`);
  const { data, count, error } = await query.order('created_at', { ascending: false }).order('id').range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) throw new Error(error.message);
  const rows = data as unknown as Movement[];
  const linkStyle = 'text-primary underline-offset-4 hover:underline';

  return (
    <>
      <PageHeader title="Stock history" description="Every change to stock, with who made it and why.">
        <form className="flex gap-2">
          <Input name="search" defaultValue={search} placeholder="Product name" aria-label="Search by product" />
          <Button type="submit" variant="outline">Search</Button>
        </form>
      </PageHeader>
      <Panel flush>
        {rows.length === 0 ? <p className="px-5 py-12 text-center text-sm text-muted-foreground">No stock changes found.</p> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Product</TableHead>
                <TableHead className="text-right">Change</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="text-muted-foreground">{formatDateTime(m.created_at)}</TableCell>
                  <TableCell className="font-medium">{m.product.name}</TableCell>
                  <TableCell className={`text-right font-medium tabular-nums ${m.change_qty > 0 ? 'text-success' : ''}`}>{m.change_qty > 0 ? `+${m.change_qty}` : `−${-m.change_qty}`}</TableCell>
                  <TableCell className="first-letter:uppercase">{m.reason}</TableCell>
                  <TableCell>
                    {m.sale && <Link className={linkStyle} href={`/admin/sales/${m.sale.id}`}>{m.sale.invoice_no}</Link>}
                    {m.purchase && <Link className={linkStyle} href={`/admin/purchases/${m.purchase.id}`}>{m.purchase.purchase_no}</Link>}
                  </TableCell>
                  <TableCell>{m.person?.full_name}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} count={count ?? 0} params={{ search }} noun="changes" />
      </Panel>
    </>
  );
}
