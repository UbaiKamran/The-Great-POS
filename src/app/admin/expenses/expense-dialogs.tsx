'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { ActionForm } from '@/components/action-form';
import { Field } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { addExpense, removeExpense } from './actions';

const SUGGESTIONS = ['Rent', 'Salaries', 'Utilities', 'Transport', 'Supplies', 'Repairs', 'Marketing', 'Other'];

export function AddExpense({ today }: { today: string }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Add expense</Button>
      <Modal open={open} onClose={close} title="Add expense">
        <ActionForm action={addExpense} onDone={close} onCancel={close} submitLabel="Save expense">
          <Field label="Category" name="category" list="expense-categories" required maxLength={60} placeholder="Rent, salaries, transport" />
          <datalist id="expense-categories">{SUGGESTIONS.map((s) => <option key={s} value={s} />)}</datalist>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Amount (PKR)" name="amount" type="number" min="0.01" step="0.01" required />
            <Field label="Date" name="spent_on" type="date" defaultValue={today} max={today} required />
          </div>
          <Field label="Note (optional)" name="note" maxLength={255} />
        </ActionForm>
      </Modal>
    </>
  );
}

export function RemoveExpense({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button variant="ghost" size="icon-sm" aria-label={`Remove ${name}`} onClick={() => setOpen(true)}><Trash2 /></Button>
      <Modal open={open} onClose={close} title={`Remove ${name}?`} description="It will no longer count in your profit reports.">
        <ActionForm action={removeExpense} onDone={close} onCancel={close} submitLabel="Remove" variant="destructive">
          <input type="hidden" name="id" value={id} />
        </ActionForm>
      </Modal>
    </>
  );
}
