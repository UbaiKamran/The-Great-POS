'use client';

import { useState } from 'react';
import { ActionForm } from '@/components/action-form';
import { Field, SelectField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { adjustProductStock } from './actions';
import type { ProductItem } from './product-dialog';

const REASONS = ['Stock count correction', 'Damaged', 'Expired', 'Lost or stolen', 'Used in the shop', 'Opening stock'];

export function AdjustStock({ product }: { product: ProductItem }) {
  const [open, setOpen] = useState(false);
  const [counted, setCounted] = useState('');
  const close = () => { setOpen(false); setCounted(''); };
  const change = counted === '' ? 0 : Number(counted) - product.stock_qty;

  return (
    <>
      <Button variant="ghost" size="sm" aria-label={`Adjust stock of ${product.name}`} onClick={() => setOpen(true)}>Adjust</Button>
      <Modal open={open} onClose={close} title={`Adjust stock: ${product.name}`}
        description="Count what is on the shelf. For new deliveries, record a purchase instead.">
        <ActionForm action={adjustProductStock} onDone={close} onCancel={close} submitLabel="Save count">
          <input type="hidden" name="product_id" value={product.id} />
          <input type="hidden" name="change_qty" value={change} />
          <Field label="Counted quantity" name="counted" type="number" min="0" step="1" required value={counted} onChange={(e) => setCounted(e.target.value)}
            hint={`The system shows ${product.stock_qty}.${change ? ` This changes it by ${change > 0 ? '+' : '−'}${Math.abs(change)}.` : ''}`} />
          <SelectField label="Reason" name="reason">{REASONS.map((r) => <option key={r}>{r}</option>)}</SelectField>
        </ActionForm>
      </Modal>
    </>
  );
}
