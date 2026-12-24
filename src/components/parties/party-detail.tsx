import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { Panel } from '@/components/panel';
import { PrintButton } from '@/components/print-button';
import { StatRow, StatTile } from '@/components/stat-tile';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { PARTY_TEXT, type LedgerRow, type Party, type PartyKind } from '@/lib/parties';
import { createClient } from '@/lib/supabase/server';
import { EditParty, PartyActiveToggle, PartyPayment } from './party-dialogs';

const LEDGER_ROWS = 100;

export async function PartyDetail({ kind, id }: { kind: PartyKind; id: string }) {
  const text = PARTY_TEXT[kind];
  const supabase = await createClient();
  const [{ data }, { data: ledger, count }] = await Promise.all([
    supabase.from(text.view).select('*').eq('id', id).maybeSingle(),
    supabase.rpc('party_ledger', { p_party: kind, p_party_id: id }, { count: 'exact' })
      .order('at', { ascending: false }).order('ref', { ascending: false }).limit(LEDGER_ROWS),
  ]);
  if (!data) notFound();
  const party = data as Party & Record<string, number>;
  const rows = (ledger ?? []) as LedgerRow[];

  return (
    <>
      <PageHeader title={party.name} back={{ href: text.path, label: text.title }}
        description={[party.contact_person, party.phone, party.address].filter(Boolean).join(' · ') || undefined}>
        <PartyActiveToggle kind={kind} party={party} />
        <EditParty kind={kind} party={party} />
        <PrintButton label="Print statement" />
        <PartyPayment kind={kind} party={party} />
      </PageHeader>
      <div className="space-y-6">
        <StatRow>
          <StatTile label={party.balance_paisa < 0 ? text.ahead : text.due} value={formatMoney(Math.abs(party.balance_paisa))} />
          <StatTile label={text.totalLabel} value={formatMoney(party[text.total])} />
          <StatTile label={text.orders} value={String(party.orders)} />
          <StatTile label="Average" value={formatMoney(party.orders ? Math.round(party[text.total] / party.orders / 100) * 100 : 0)} />
        </StatRow>
        <Panel title="Account statement" flush
          description={(count ?? 0) > LEDGER_ROWS ? `Latest ${LEDGER_ROWS} of ${count} entries` : 'Newest first'}>
          {rows.length === 0 ? <p className="px-5 pb-8 text-sm text-muted-foreground">Nothing on this account yet.</p> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Entry</TableHead>
                  <TableHead className="text-right">{text.added}</TableHead>
                  <TableHead className="text-right">Paid</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r, i) => (
                  <TableRow key={`${r.at}-${r.ref}-${i}`}>
                    <TableCell className="text-muted-foreground">{formatDate(r.at)}</TableCell>
                    <TableCell>{r.ref_id
                      ? <Link href={`${text.docPath}/${r.ref_id}`} className="text-primary underline-offset-4 hover:underline">{r.ref}</Link>
                      : <>Payment <span className="text-muted-foreground">{r.ref}</span></>}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.added_paisa ? formatMoney(r.added_paisa) : ''}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.paid_paisa ? formatMoney(r.paid_paisa) : ''}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatMoney(r.balance_paisa)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>
      </div>
    </>
  );
}
