'use client';

import { useState } from 'react';
import { ActionForm } from '@/components/action-form';
import { Field, SelectField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { reverseSale } from '../actions';

export function ReverseSale({ id, invoiceNo }: { id: string; invoiceNo: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>Refund or void</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Refund or void ${invoiceNo}`}
        description="The items go back into stock and the sale leaves your totals. This cannot be undone.">
        <ActionForm action={reverseSale} onDone={() => setOpen(false)} onCancel={() => setOpen(false)} submitLabel="Confirm" variant="destructive">
          <input type="hidden" name="id" value={id} />
          <SelectField label="What happened?" name="kind">
            <option value="refunded">Refund: customer returned everything</option>
            <option value="voided">Void: sale was entered by mistake</option>
          </SelectField>
          <Field label="Reason" name="reason" required minLength={3} maxLength={255} />
        </ActionForm>
      </Modal>
    </>
  );
}
