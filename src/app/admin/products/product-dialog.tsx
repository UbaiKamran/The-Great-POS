'use client';

import { useState } from 'react';
import { ActionForm } from '@/components/action-form';
import { Field, SelectField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { paisaToRupees } from '@/lib/money';
import { createProduct, updateProduct } from './actions';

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
  price_paisa: number;
  cost_paisa: number;
  stock_qty: number;
  reorder_level: number;
  category_id: string | null;
  is_active: boolean;
  categories?: { name: string } | null;
}

export function EditProduct({ product, categories }: { product?: ProductItem; categories: CategoryItem[] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  // Keep the product's own category selectable even after it was hidden.
  const choices = categories.filter((c) => c.is_active || c.id === product?.category_id);

  return (
    <>
      {product
        ? <Button variant="ghost" size="sm" aria-label={`Edit ${product.name}`} onClick={() => setOpen(true)}>Edit</Button>
        : <Button onClick={() => setOpen(true)}>Add product</Button>}
      <Modal open={open} onClose={close} title={product ? `Edit ${product.name}` : 'Add product'}
        description={product ? undefined : 'Stock starts at 0. Record a purchase to add stock.'}>
        <ActionForm action={product ? updateProduct : createProduct} onDone={close} onCancel={close} submitLabel="Save product">
          {product && <input type="hidden" name="id" value={product.id} />}
          <Field label="Name" name="name" defaultValue={product?.name} required maxLength={255} />
          <div className="grid grid-cols-2 gap-4">
            <Field label="Barcode" name="barcode" defaultValue={product?.barcode ?? ''} maxLength={100} />
            <Field label="SKU" name="sku" defaultValue={product?.sku ?? ''} maxLength={100} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Selling price (PKR)" name="price_rupees" type="number" min="0" step="0.01" required
              defaultValue={product && paisaToRupees(product.price_paisa)} />
            <Field label="Cost price (PKR)" name="cost_rupees" type="number" min="0" step="0.01"
              defaultValue={product ? paisaToRupees(product.cost_paisa) : ''} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <SelectField label="Category" name="category_id" defaultValue={product?.category_id ?? ''}>
              <option value="">None</option>
              {choices.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </SelectField>
            <Field label="Reorder level" name="reorder_level" type="number" min="0" step="1" required defaultValue={product?.reorder_level ?? 5}
              hint="Warn when stock falls to this." />
          </div>
        </ActionForm>
      </Modal>
    </>
  );
}
