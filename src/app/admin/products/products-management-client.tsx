'use client';

import { useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent } from '@/components/ui/card';
import { ProductDialog, ProductItem, CategoryItem } from './product-dialog';
import { StockAdjustDialog } from './stock-adjust-dialog';
import { CategoryDialog } from './category-dialog';
import { toggleProductStatus } from './actions';
import { formatMoney } from '@/lib/money';
import {
  Plus,
  Search,
  Layers,
  Pencil,
  Power,
  CheckCircle,
  XCircle,
  Package,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';

interface ProductsManagementClientProps {
  products: ProductItem[];
  categories: CategoryItem[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
  searchQuery: string;
}

export function ProductsManagementClient({
  products,
  categories,
  totalCount,
  currentPage,
  pageSize,
  searchQuery,
}: ProductsManagementClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [searchInput, setSearchInput] = useState(searchQuery);

  // Modal dialog states
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);

  const [isAdjustDialogOpen, setIsAdjustDialogOpen] = useState(false);
  const [adjustingProduct, setAdjustingProduct] = useState<ProductItem | null>(null);

  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);

  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  function updateQueryParams(params: Record<string, string | null>) {
    const nextParams = new URLSearchParams(searchParams.toString());
    for (const [key, val] of Object.entries(params)) {
      if (val === null || val === '') {
        nextParams.delete(key);
      } else {
        nextParams.set(key, val);
      }
    }
    router.push(`/admin/products?${nextParams.toString()}`);
  }

  function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    updateQueryParams({ search: searchInput.trim() || null, page: '1' });
  }

  function handleClearSearch() {
    setSearchInput('');
    updateQueryParams({ search: null, page: '1' });
  }

  function handlePageChange(newPage: number) {
    if (newPage < 1 || newPage > totalPages) return;
    updateQueryParams({ page: newPage.toString() });
  }

  function handleOpenCreate() {
    setEditingProduct(null);
    setIsProductDialogOpen(true);
  }

  function handleOpenEdit(product: ProductItem) {
    setEditingProduct(product);
    setIsProductDialogOpen(true);
  }

  function handleOpenAdjust(product: ProductItem) {
    setAdjustingProduct(product);
    setIsAdjustDialogOpen(true);
  }

  function handleToggleStatus(productId: string, currentStatus: boolean) {
    startTransition(async () => {
      const result = await toggleProductStatus(productId, !currentStatus);
      if (result?.error) {
        alert(result.error);
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Header & Main Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Product Catalog & Inventory</h2>
          <p className="text-sm text-muted-foreground">
            Manage store catalog, prices, and audited stock adjustments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setIsCategoryDialogOpen(true)}
            className="gap-2"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Categories ({categories.length})
          </Button>
          <Button onClick={handleOpenCreate} className="gap-2">
            <Plus className="h-4 w-4" />
            New Product
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="p-4">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by product name, SKU, or barcode..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button type="submit" variant="default" className="shrink-0">
              Search
            </Button>
            {searchQuery && (
              <Button
                type="button"
                variant="ghost"
                onClick={handleClearSearch}
                className="shrink-0"
              >
                Clear
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Products Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product Name</TableHead>
                <TableHead>Identifiers</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Retail Price</TableHead>
                <TableHead className="text-right">Cost Price</TableHead>
                <TableHead className="text-center">Stock</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                    <Package className="mx-auto h-8 w-8 opacity-40 mb-2" />
                    No products found. {searchQuery ? 'Try adjusting your search.' : 'Create your first product.'}
                  </TableCell>
                </TableRow>
              ) : (
                products.map((product) => {
                  const isOutOfStock = product.stock_qty <= 0;
                  const isLowStock = product.stock_qty > 0 && product.stock_qty <= 5;

                  return (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium">
                        <div className="flex flex-col">
                          <span>{product.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <div className="flex flex-col gap-0.5">
                          {product.sku && <span>SKU: {product.sku}</span>}
                          {product.barcode && <span>Barcode: {product.barcode}</span>}
                          {!product.sku && !product.barcode && <span className="italic">—</span>}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        {product.categories ? (
                          <span className="rounded-md bg-muted px-2 py-0.5 text-foreground font-medium">
                            {product.categories.name}
                          </span>
                        ) : (
                          <span className="text-muted-foreground italic">Uncategorized</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium text-foreground">
                        {formatMoney(product.price_paisa)}
                      </TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {formatMoney(product.cost_paisa)}
                      </TableCell>
                      <TableCell className="text-center">
                        {isOutOfStock ? (
                          <Badge variant="destructive" className="font-semibold text-xs">
                            Out of stock (0)
                          </Badge>
                        ) : isLowStock ? (
                          <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 border-amber-300 font-semibold text-xs">
                            Low stock ({product.stock_qty})
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="font-medium text-xs">
                            {product.stock_qty} in stock
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {product.is_active ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                            <CheckCircle className="h-3.5 w-3.5" /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-destructive">
                            <XCircle className="h-3.5 w-3.5" /> Inactive
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1 text-xs"
                            onClick={() => handleOpenAdjust(product)}
                            title="Adjust or Restock Inventory"
                          >
                            <Layers className="h-3.5 w-3.5 text-primary" />
                            Stock
                          </Button>
                          <Button
                            variant="outline"
                            size="icon-sm"
                            className="h-8 w-8"
                            onClick={() => handleOpenEdit(product)}
                            title="Edit Product"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant={product.is_active ? 'outline' : 'default'}
                            size="sm"
                            className="h-8 gap-1 text-xs"
                            disabled={isPending}
                            onClick={() => handleToggleStatus(product.id, product.is_active)}
                            title={product.is_active ? 'Deactivate Product' : 'Activate Product'}
                          >
                            <Power className="h-3.5 w-3.5" />
                            {product.is_active ? 'Disable' : 'Enable'}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {/* Pagination Controls */}
          <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground">
            <div>
              Showing{' '}
              <strong className="text-foreground">
                {totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1}
              </strong>{' '}
              to{' '}
              <strong className="text-foreground">
                {Math.min(currentPage * pageSize, totalCount)}
              </strong>{' '}
              of <strong className="text-foreground">{totalCount}</strong> products
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage <= 1 || isPending}
                className="gap-1"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <span className="text-xs font-medium">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= totalPages || isPending}
                className="gap-1"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modals */}
      <ProductDialog
        isOpen={isProductDialogOpen}
        onClose={() => {
          setIsProductDialogOpen(false);
          setEditingProduct(null);
        }}
        product={editingProduct}
        categories={categories}
      />

      <StockAdjustDialog
        isOpen={isAdjustDialogOpen}
        onClose={() => {
          setIsAdjustDialogOpen(false);
          setAdjustingProduct(null);
        }}
        product={adjustingProduct}
      />

      <CategoryDialog
        isOpen={isCategoryDialogOpen}
        onClose={() => setIsCategoryDialogOpen(false)}
        categories={categories}
      />
    </div>
  );
}
