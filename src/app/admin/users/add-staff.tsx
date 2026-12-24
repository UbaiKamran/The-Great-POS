'use client';

import { useState } from 'react';
import { ActionForm } from '@/components/action-form';
import { Field, SelectField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { createStaff } from './actions';

export function AddStaff() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Add staff</Button>
      <Modal open={open} onClose={close} title="Add staff" description="They sign in with this email and password.">
        <ActionForm action={createStaff} onDone={close} onCancel={close} submitLabel="Create account">
          <Field label="Full name" name="fullName" required minLength={2} autoComplete="off" />
          <Field label="Email" name="email" type="email" required autoComplete="off" />
          <Field label="Password" name="password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters." />
          <SelectField label="Role" name="role" defaultValue="cashier">
            <option value="cashier">Cashier</option>
            <option value="admin">Admin</option>
          </SelectField>
        </ActionForm>
      </Modal>
    </>
  );
}
