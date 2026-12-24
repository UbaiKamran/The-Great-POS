import { PageHeader } from '@/components/page-header';
import { createClient } from '@/lib/supabase/server';
import { PurchaseForm, type PurchaseProduct } from './purchase-form';

/** Reads every active product; the API returns at most 1,000 rows at a time. */
async function allProducts(): Promise<PurchaseProduct[]> {
  const supabase = await createClient();
  const all: PurchaseProduct[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('products').select('id, name, sku, barcode, cost_paisa, stock_qty')
      .eq('is_active', true).order('name').order('id').range(from, from + 999);
    if (error) throw new Error(error.message);
    all.push(...data);
    if (data.length < 1000) return all;
  }
}

export default async function NewPurchasePage({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  const { product } = await searchParams;
  const supabase = await createClient();
  const [{ data: suppliers }, products] = await Promise.all([
    supabase.from('suppliers').select('id, name').eq('is_active', true).order('name'),
    allProducts(),
  ]);
  return (
    <>
      <PageHeader title="New purchase" back={{ href: '/admin/purchases', label: 'Purchases' }}
        description="Saving adds these items to stock and updates their average cost." />
      <PurchaseForm suppliers={suppliers ?? []} products={products} initialProductId={product} />
    </>
  );
}
