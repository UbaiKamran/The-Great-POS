'use client';

import { useState, useTransition } from 'react';
import { FormError } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { createCategory, toggleCategoryStatus, updateCategory } from './actions';
import type { CategoryItem } from './product-dialog';

export function CategoryDialog({ categories }: { categories: CategoryItem[] }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [editing, setEditing] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<{ error?: string }>, after?: () => void) {
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (result.error) setError(result.error);
      else after?.();
    });
  }

  function save(e: React.FormEvent<HTMLFormElement>, id?: string) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    if (id) {
      data.set('id', id);
      run(() => updateCategory(data), () => setEditing(null));
    } else run(() => createCategory(data), () => form.reset());
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>Categories</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Categories" description="Hidden categories no longer appear at the register.">
        <div className="space-y-4">
          <FormError message={error} />
          <form onSubmit={(e) => save(e)} className="flex gap-2">
            <Input name="name" placeholder="New category" aria-label="New category name" required maxLength={100} />
            <Button type="submit" disabled={isPending}>Add</Button>
          </form>
          <ul className="divide-y rounded-lg border">
            {categories.map((c) => (
              <li key={c.id} className="px-3 py-2">
                {editing === c.id ? (
                  <form onSubmit={(e) => save(e, c.id)} className="flex gap-2">
                    <Input name="name" defaultValue={c.name} aria-label={`Rename ${c.name}`} required maxLength={100} autoFocus />
                    <Button type="submit" disabled={isPending}>Save</Button>
                    <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className={c.is_active ? '' : 'text-muted-foreground'}>{c.name}{!c.is_active && ' (hidden)'}</span>
                    <span className="flex gap-1">
                      <Button variant="ghost" size="sm" aria-label={`Rename ${c.name}`} onClick={() => setEditing(c.id)}>Rename</Button>
                      <Button variant="ghost" size="sm" disabled={isPending} aria-label={`${c.is_active ? 'Hide' : 'Show'} ${c.name}`}
                        onClick={() => run(() => toggleCategoryStatus(c.id, !c.is_active))}>{c.is_active ? 'Hide' : 'Show'}</Button>
                    </span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </Modal>
    </>
  );
}
