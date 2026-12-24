import { PageHeader } from '@/components/page-header';
import { Pagination, pageNumber } from '@/components/pagination';
import { Panel } from '@/components/panel';
import { SegmentedLinks } from '@/components/segmented-links';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { likePattern } from '@/lib/search';
import { createClient } from '@/lib/supabase/server';
import { CategoryDialog } from './category-dialog';
import { EditProduct, type CategoryItem, type ProductItem } from './product-dialog';
import { ProductsTable } from './products-table';

const PAGE_SIZE = 25;
const TABS = [
  { key: 'active', label: 'On sale', href: '/admin/products' },
  { key: 'low', label: 'Low stock', href: '/admin/products?stock=low' },
  { key: 'archived', label: 'Archived', href: '/admin/products?stock=archived' },
];

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ search?: string; stock?: string; page?: string }> }) {
  const params = await searchParams;
  const page = pageNumber(params.page);
  const search = params.search?.trim().slice(0, 100) || undefined;
  const stock = params.stock === 'low' || params.stock === 'archived' ? params.stock : undefined;

  const supabase = await createClient();
  let query = supabase.from('products').select(
    'id, name, sku, barcode, price_paisa, cost_paisa, stock_qty, reorder_level, category_id, is_active, categories(name)', { count: 'exact' }
  ).eq('is_active', stock !== 'archived');
  if (stock === 'low') query = query.eq('is_low', true);
  if (search) {
    const pattern = likePattern(search);
    query = query.or(`name.ilike.${pattern},sku.ilike.${pattern},barcode.ilike.${pattern}`);
  }
  const [{ data, count, error }, { data: categories }] = await Promise.all([
    query.order('name').order('id').range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    supabase.from('categories').select('id, name, is_active').order('name'),
  ]);
  if (error) throw new Error(error.message);
  const allCategories: CategoryItem[] = categories ?? [];

  return (
    <>
      <PageHeader title="Products" description="Your catalogue, prices and stock levels.">
        <CategoryDialog categories={allCategories} />
        <EditProduct categories={allCategories} />
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedLinks label="Show" options={TABS} active={stock ?? 'active'} />
        <form className="flex gap-2">
          {stock && <input type="hidden" name="stock" value={stock} />}
          <Input name="search" defaultValue={search} placeholder="Name, SKU or barcode" aria-label="Search products" />
          <Button type="submit" variant="outline">Search</Button>
        </form>
      </div>
      <Panel flush>
        <ProductsTable products={data as unknown as ProductItem[]} categories={allCategories} />
        <Pagination page={page} pageSize={PAGE_SIZE} count={count ?? 0} params={{ search, stock }} noun="products" />
      </Panel>
    </>
  );
}
