'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/form-fields';
import type { ActionResult } from '@/lib/action-result';

interface ActionFormProps {
  action: (data: FormData) => Promise<ActionResult>;
  onDone?: (result: ActionResult) => void;
  onCancel?: () => void;
  submitLabel: string;
  variant?: 'default' | 'destructive';
  successMessage?: string;
  children: React.ReactNode;
}

/** A form that runs a server action, shows its error, and reports success. */
export function ActionForm({ action, onDone, onCancel, submitLabel, variant = 'default', successMessage, children }: ActionFormProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    e.stopPropagation(); // dialogs can sit inside another form's React tree
    const data = new FormData(e.currentTarget);
    setError(undefined);
    setSaved(false);
    startTransition(async () => {
      try {
        const result = await action(data);
        if (result.error) return setError(result.error);
        setSaved(true);
        onDone?.(result);
      } catch {
        setError('Could not save. Check your connection and try again.');
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormError message={error} />
      {children}
      <div className="flex items-center justify-end gap-2 pt-2">
        {saved && successMessage && <p role="status" className="mr-auto text-sm text-success">{successMessage}</p>}
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" variant={variant} disabled={isPending}>{isPending ? 'Saving…' : submitLabel}</Button>
      </div>
    </form>
  );
}
