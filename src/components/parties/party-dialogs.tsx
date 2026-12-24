'use client';

import { useState } from 'react';
import { ActionForm } from '@/components/action-form';
import { Field, MethodField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { recordPartyPayment, saveParty, setPartyActive } from '@/app/admin/party-actions';
import { formatMoney } from '@/lib/money';
import { PARTY_TEXT, type Party, type PartyKind } from '@/lib/parties';

export function EditParty({ kind, party }: { kind: PartyKind; party?: Party }) {
  const [open, setOpen] = useState(false);
  const { noun } = PARTY_TEXT[kind];
  const close = () => setOpen(false);
  return (
    <>
      <Button variant={party ? 'outline' : 'default'} onClick={() => setOpen(true)}>{party ? 'Edit' : `Add ${noun}`}</Button>
      <Modal open={open} onClose={close} title={party ? `Edit ${party.name}` : `Add ${noun}`}>
        <ActionForm action={saveParty.bind(null, kind)} onDone={close} onCancel={close} submitLabel="Save">
          {party && <input type="hidden" name="id" value={party.id} />}
          <Field label="Name" name="name" defaultValue={party?.name} required minLength={2} maxLength={120} />
          {kind === 'supplier' && <Field label="Contact person" name="contact_person" defaultValue={party?.contact_person ?? ''} maxLength={120} />}
          <Field label="Phone" name="phone" type="tel" defaultValue={party?.phone ?? ''} maxLength={30} />
          <Field label="Address" name="address" defaultValue={party?.address ?? ''} maxLength={255} />
        </ActionForm>
      </Modal>
    </>
  );
}

export function PartyPayment({ kind, party }: { kind: PartyKind; party: Party }) {
  const [open, setOpen] = useState(false);
  const text = PARTY_TEXT[kind];
  const close = () => setOpen(false);
  if (party.balance_paisa <= 0) return null;
  return (
    <>
      <Button onClick={() => setOpen(true)}>{text.pay}</Button>
      <Modal open={open} onClose={close} title={`${text.pay}: ${party.name}`} description={`Balance due: ${formatMoney(party.balance_paisa)}`}>
        <ActionForm action={recordPartyPayment.bind(null, kind)} onDone={close} onCancel={close} submitLabel="Save payment">
          <input type="hidden" name="party_id" value={party.id} />
          <Field label="Amount (PKR)" name="amount" type="number" inputMode="decimal" step="0.01" min="0.01"
            max={party.balance_paisa / 100} defaultValue={party.balance_paisa / 100} required />
          <MethodField />
          <Field label="Note (optional)" name="note" maxLength={255} />
        </ActionForm>
      </Modal>
    </>
  );
}

export function PartyActiveToggle({ kind, party }: { kind: PartyKind; party: Party }) {
  return (
    <form action={async () => { await setPartyActive(kind, party.id, !party.is_active); }}>
      <Button type="submit" variant="ghost">{party.is_active ? 'Archive' : 'Restore'}</Button>
    </form>
  );
}
