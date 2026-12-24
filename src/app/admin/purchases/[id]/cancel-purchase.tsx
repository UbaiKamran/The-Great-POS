'use client';

import { useState } from 'react';
import { ActionForm } from '@/components/action-form';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { cancelPurchase } from '../actions';

export function CancelPurchase({ id, number }: { id: string; number: string }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>Cancel purchase</Button>
      <Modal open={open} onClose={close} title={`Cancel ${number}?`}
        description="The items come back out of stock and the supplier balance is reversed. This cannot be undone.">
        <ActionForm action={cancelPurchase} onDone={close} onCancel={close} submitLabel="Cancel purchase" variant="destructive">
          <input type="hidden" name="id" value={id} />
        </ActionForm>
      </Modal>
    </>
  );
}
