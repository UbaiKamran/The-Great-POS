import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { LogoutButton } from '@/components/logout-button';
import { AdminNav } from '@/components/admin-nav';
import { ProductsManagementClient } from './products-management-client';
import { ProductItem } from './product-dialog';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{
    search?: string;
    page?: string;
  }>;
}

const PAGE_SIZE = 20;

export default async function AdminProductsPage({ searchParams }: PageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: currentProfile } = await supabase
    .from('profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .single();

  if (!currentProfile || currentProfile.role !== 'admin' || !currentProfile.is_active) {
    redirect('/pos');
  }

  const resolvedParams = await searchParams;
  const searchQuery = resolvedParams.search ? resolvedParams.search.trim() : '';
  const pageParam = parseInt(resolvedParams.page || '1', 10);
  const currentPage = isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;

  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from('products')
    .select(
      'id, name, sku, barcode, price_paisa, cost_paisa, stock_qty, category_id, is_active, created_at, categories(id, name)',
      { count: 'exact' }
    );

  if (searchQuery) {
    // Escape commas and special characters for Supabase .or()
    const cleanSearch = searchQuery.replace(/[%,]/g, '');
    query = query.or(`name.ilike.%${cleanSearch}%,sku.ilike.%${cleanSearch}%,barcode.ilike.%${cleanSearch}%`);
  }

  const { data: products, count, error } = await query
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error(`Failed to load products: ${error.message}`);
  }

  const { data: categories, error: catError } = await supabase
    .from('categories')
    .select('id, name, is_active')
    .order('name', { ascending: true });

  if (catError) {
    throw new Error(`Failed to load categories: ${catError.message}`);
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="border-b bg-background px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">POS Admin Console</h1>
            <p className="text-xs text-muted-foreground">Product Catalog & Stock Management</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-muted-foreground">
              Admin: <strong className="text-foreground">{user.email}</strong>
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <AdminNav />
      <main className="mx-auto max-w-6xl p-6">
        <ProductsManagementClient
          products={(products as unknown as ProductItem[]) || []}
          categories={categories || []}
          totalCount={count ?? 0}
          currentPage={currentPage}
          pageSize={PAGE_SIZE}
          searchQuery={searchQuery}
        />
      </main>
    </div>
  );
}
