import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { PrintButton } from '@/components/print-button';
import { Receipt } from '@/components/receipt';
import { loadReceipt } from '@/lib/receipt';
import { createClient } from '@/lib/supabase/server';

export default async function MySalePage({ params }: { params: Promise<{ id: string }> }) {
  const sale = await loadReceipt(await createClient(), (await params).id);
  if (!sale) notFound();
  return (
    <main className="mx-auto w-full max-w-md px-4 py-6">
      <PageHeader title={sale.invoice_no} back={{ href: '/pos/sales', label: 'My sales' }}><PrintButton label="Print receipt" variant="default" /></PageHeader>
      <div className="receipt-edge rounded-t-xl border border-b-0 bg-card p-6"><Receipt sale={sale} /></div>
    </main>
  );
}
