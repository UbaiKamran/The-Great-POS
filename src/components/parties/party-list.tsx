import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { Pagination, pageNumber } from '@/components/pagination';
import { Panel } from '@/components/panel';
import { SegmentedLinks } from '@/components/segmented-links';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatMoney } from '@/lib/money';
import { PARTY_TEXT, type Party, type PartyKind } from '@/lib/parties';
import { likePattern } from '@/lib/search';
import { createClient } from '@/lib/supabase/server';
import { EditParty } from './party-dialogs';

const PAGE_SIZE = 25;
export type PartyListParams = { search?: string; show?: string; page?: string };

export function Balance({ kind, paisa }: { kind: PartyKind; paisa: number }) {
  const text = PARTY_TEXT[kind];
  if (paisa === 0) return <span className="text-muted-foreground">Settled</span>;
  return paisa > 0
    ? <StatusBadge tone="warn">{text.due} {formatMoney(paisa)}</StatusBadge>
    : <StatusBadge tone="good">{text.ahead} {formatMoney(-paisa)}</StatusBadge>;
}

export async function PartyList({ kind, params }: { kind: PartyKind; params: PartyListParams }) {
  const text = PARTY_TEXT[kind];
  const page = pageNumber(params.page);
  const search = params.search?.trim().slice(0, 100) || undefined;
  const show = params.show === 'due' || params.show === 'archived' ? params.show : undefined;

  const supabase = await createClient();
  let query = supabase.from(text.view).select('*', { count: 'exact' }).eq('is_active', show !== 'archived');
  if (show === 'due') query = query.gt('balance_paisa', 0);
  if (search) query = query.or(`name.ilike.${likePattern(search)},phone.ilike.${likePattern(search)}`);
  const { data, count, error } = await query
    .order('balance_paisa', { ascending: false }).order('name')
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) throw new Error(error.message);

  const tabs = [{ key: 'all', label: 'All' }, { key: 'due', label: 'Balance due' }, { key: 'archived', label: 'Archived' }];
  return (
    <>
      <PageHeader title={text.title} description={text.description}><EditParty kind={kind} /></PageHeader>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedLinks label="Show" active={show ?? 'all'}
          options={tabs.map((t) => ({ ...t, href: t.key === 'all' ? text.path : `${text.path}?show=${t.key}` }))} />
        <form className="flex gap-2">
          {show && <input type="hidden" name="show" value={show} />}
          <Input name="search" defaultValue={search} placeholder="Name or phone" aria-label={`Search ${text.title.toLowerCase()}`} />
          <Button type="submit" variant="outline">Search</Button>
        </form>
      </div>
      <Panel flush>
        {data.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-muted-foreground">No {text.title.toLowerCase()} found.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead className="text-right">{text.orders}</TableHead>
                <TableHead className="text-right">{text.totalLabel}</TableHead>
                <TableHead className="text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data as (Party & Record<string, number>)[]).map((p) => (
                <TableRow key={p.id}>
                  <TableCell><Link href={`${text.path}/${p.id}`} className="font-medium text-primary underline-offset-4 hover:underline">{p.name}</Link></TableCell>
                  <TableCell className="tabular-nums">{p.phone ?? '–'}</TableCell>
                  <TableCell className="text-right tabular-nums">{p.orders}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(p[text.total])}</TableCell>
                  <TableCell className="text-right"><Balance kind={kind} paisa={p.balance_paisa} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} count={count ?? 0} params={{ search, show }} noun={text.title.toLowerCase()} />
      </Panel>
    </>
  );
}
