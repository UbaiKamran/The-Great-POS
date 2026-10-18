'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { createProduct, updateProduct } from './actions';
import { paisaToRupees } from '@/lib/money';
import { X, AlertCircle } from 'lucide-react';

export interface CategoryItem {
  id: string;
  name: string;
  is_active: boolean;
}

export interface ProductItem {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  price_paisa: number | bigint;
  cost_paisa: number | bigint;
  stock_qty: number;
  category_id: string | null;
  is_active: boolean;
  categories?: { id: string; name: string } | null;
}

interface ProductDialogProps {
  product?: ProductItem | null;
  categories: CategoryItem[];
  isOpen: boolean;
  onClose: () => void;
}

export function ProductDialog({
  product,
  categories,
  isOpen,
  onClose,
}: ProductDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isEdit = !!product;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = isEdit ? await updateProduct(formData) : await createProduct(formData);
      if (result?.error) {
        setFormError(result.error);
      } else {
        onClose();
      }
    });
  }

  // Active categories plus the current product's category if it was previously deactivated
  const selectableCategories = categories.filter(
    (c) => c.is_active || (product && product.category_id === c.id)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <Card className="w-full max-w-lg border-primary/20 shadow-xl">
        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="text-lg">
              {isEdit ? 'Edit Product' : 'Add New Product'}
            </CardTitle>
            <CardDescription>
              {isEdit
                ? 'Update catalog details. Stock quantity cannot be edited here directly.'
                : 'Enter catalog details. Stock starts at 0 and is managed through stock movements.'}
            </CardDescription>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} disabled={isPending}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {formError && (
              <div className="flex items-center gap-2 rounded-md bg-destructive/15 p-3 text-sm font-medium text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {isEdit && <input type="hidden" name="id" value={product.id} />}

            <div className="space-y-2">
              <Label htmlFor="name">Product Name *</Label>
              <Input
                id="name"
                name="name"
                defaultValue={product?.name || ''}
                placeholder="e.g. Basmati Rice 5kg"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sku">SKU</Label>
                <Input
                  id="sku"
                  name="sku"
                  defaultValue={product?.sku || ''}
                  placeholder="e.g. RIC-BAS-005"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="barcode">Barcode</Label>
                <Input
                  id="barcode"
                  name="barcode"
                  defaultValue={product?.barcode || ''}
                  placeholder="e.g. 896400012345"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category_id">Category</Label>
              <select
                id="category_id"
                name="category_id"
                defaultValue={product?.category_id || ''}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none"
              >
                <option value="">-- No Category --</option>
                {selectableCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {!c.is_active ? '(Inactive)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price_rupees">Retail Price (PKR) *</Label>
                <Input
                  id="price_rupees"
                  name="price_rupees"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={product ? paisaToRupees(product.price_paisa) : ''}
                  placeholder="0.00"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cost_rupees">Cost Price (PKR)</Label>
                <Input
                  id="cost_rupees"
                  name="cost_rupees"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={product ? paisaToRupees(product.cost_paisa) : '0.00'}
                  placeholder="0.00"
                />
              </div>
            </div>

            {isEdit && (
              <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
                <p className="font-semibold text-foreground">
                  Current Stock: {product.stock_qty} units
                </p>
                <p className="mt-0.5">
                  Stock updates are strictly audited and must be done using the <strong>Adjust Stock</strong> action.
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
              </Button>
            </div>
          </CardContent>
        </form>
      </Card>
    </div>
  );
}
