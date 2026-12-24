import { PageHeader } from '@/components/page-header';
import { Pagination, pageNumber } from '@/components/pagination';
import { Panel } from '@/components/panel';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate, today } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { createClient } from '@/lib/supabase/server';
import { AddExpense, RemoveExpense } from './expense-dialogs';

const PAGE_SIZE = 25;

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = pageNumber((await searchParams).page);
  const supabase = await createClient();
  const { data, count, error } = await supabase.from('expenses')
    .select('id, category, amount_paisa, note, spent_on', { count: 'exact' })
    .eq('is_active', true).order('spent_on', { ascending: false }).order('created_at', { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) throw new Error(error.message);

  return (
    <>
      <PageHeader title="Expenses" description="Rent, wages and other running costs. Reports subtract these from your profit.">
        <AddExpense today={today()} />
      </PageHeader>
      <Panel flush>
        {data.length === 0 ? <p className="px-5 py-12 text-center text-sm text-muted-foreground">No expenses recorded yet.</p> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Note</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead><span className="sr-only">Remove</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="text-muted-foreground">{formatDate(e.spent_on)}</TableCell>
                  <TableCell className="font-medium">{e.category}</TableCell>
                  <TableCell className="whitespace-normal">{e.note}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatMoney(e.amount_paisa)}</TableCell>
                  <TableCell className="py-1 text-right"><RemoveExpense id={e.id} name={e.category} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} count={count ?? 0} params={{}} noun="expenses" />
      </Panel>
    </>
  );
}
