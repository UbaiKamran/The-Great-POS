'use client';

import { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { ActionForm } from '@/components/action-form';
import { Field } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { addCustomer } from './actions';
import type { PosCustomer } from './types';

interface CustomerPickerProps {
  customers: PosCustomer[];
  value: PosCustomer | null;
  onChange: (customer: PosCustomer | null) => void;
}

export function CustomerPicker({ customers, value, onChange }: CustomerPickerProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [adding, setAdding] = useState(false);
  const term = text.trim().toLowerCase();
  const matches = customers.filter((c) => !term || c.name.toLowerCase().includes(term) || c.phone?.includes(term)).slice(0, 50);

  function choose(customer: PosCustomer) {
    onChange(customer);
    setOpen(false);
    setAdding(false);
    setText('');
  }

  async function save(data: FormData) {
    const result = await addCustomer(data);
    if (result.customer) choose(result.customer);
    return { error: result.error };
  }

  return (
    <>
      {value ? (
        <div className="flex h-11 items-center justify-between rounded-lg border border-primary pl-3 text-sm">
          <span className="truncate"><span className="font-medium">{value.name}</span> <span className="text-muted-foreground">{value.phone}</span></span>
          <Button variant="ghost" size="icon" aria-label={`Remove ${value.name}`} onClick={() => onChange(null)}><X /></Button>
        </div>
      ) : (
        <Button variant="outline" className="h-11 w-full justify-start" onClick={() => setOpen(true)}><UserPlus aria-hidden="true" /> Add a customer (optional)</Button>
      )}
      <Modal open={open} onClose={() => { setOpen(false); setAdding(false); }} title={adding ? 'New customer' : 'Choose a customer'}>
        {adding ? (
          <ActionForm action={save} onCancel={() => setAdding(false)} submitLabel="Save customer">
            <Field label="Name" name="name" defaultValue={text} required minLength={2} maxLength={120} autoFocus />
            <Field label="Phone (optional)" name="phone" type="tel" maxLength={30} />
          </ActionForm>
        ) : (
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Name or phone" aria-label="Search customers" className="h-11" />
              <Button className="h-11" onClick={() => setAdding(true)}>New</Button>
            </div>
            <ul className="max-h-72 divide-y overflow-y-auto rounded-lg border">
              {matches.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">No customer found.</li>}
              {matches.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => choose(c)} className="flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none">
                    <span>{c.name}</span><span className="text-muted-foreground tabular-nums">{c.phone}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>
    </>
  );
}
