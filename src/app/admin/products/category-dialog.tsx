'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { createCategory, updateCategory, toggleCategoryStatus } from './actions';
import { CategoryItem } from './product-dialog';
import { X, Plus, Edit2, Power, Check, AlertCircle, CheckCircle, XCircle } from 'lucide-react';

interface CategoryDialogProps {
  categories: CategoryItem[];
  isOpen: boolean;
  onClose: () => void;
}

export function CategoryDialog({
  categories,
  isOpen,
  onClose,
}: CategoryDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  if (!isOpen) return null;

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setFormError(null);

    const formData = new FormData();
    formData.append('name', newCategoryName.trim());

    startTransition(async () => {
      const result = await createCategory(formData);
      if (result?.error) {
        setFormError(result.error);
      } else {
        setNewCategoryName('');
      }
    });
  }

  function handleStartEdit(category: CategoryItem) {
    setEditingId(category.id);
    setEditingName(category.name);
    setFormError(null);
  }

  function handleCancelEdit() {
    setEditingId(null);
    setEditingName('');
  }

  async function handleSaveEdit(id: string) {
    if (!editingName.trim()) return;
    setFormError(null);

    const formData = new FormData();
    formData.append('id', id);
    formData.append('name', editingName.trim());

    startTransition(async () => {
      const result = await updateCategory(formData);
      if (result?.error) {
        setFormError(result.error);
      } else {
        setEditingId(null);
      }
    });
  }

  function handleToggle(id: string, currentStatus: boolean) {
    setFormError(null);
    startTransition(async () => {
      const result = await toggleCategoryStatus(id, !currentStatus);
      if (result?.error) {
        setFormError(result.error);
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <Card className="w-full max-w-lg border-primary/20 shadow-xl max-h-[90vh] flex flex-col">
        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="text-lg">Category Management</CardTitle>
            <CardDescription>
              Create and manage product categories. Deletion is restricted to maintain data integrity.
            </CardDescription>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} disabled={isPending}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-4 overflow-y-auto pr-2">
          {formError && (
            <div className="flex items-center gap-2 rounded-md bg-destructive/15 p-3 text-sm font-medium text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* New category inline form */}
          <form onSubmit={handleCreate} className="flex gap-2">
            <div className="flex-1">
              <Input
                placeholder="New category name (e.g. Beverages)"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                disabled={isPending}
                required
              />
            </div>
            <Button type="submit" disabled={isPending || !newCategoryName.trim()} className="gap-1.5 shrink-0">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </form>

          {/* Category list */}
          <div className="space-y-2 pt-2 border-t">
            <Label className="text-xs text-muted-foreground uppercase tracking-wider">
              Existing Categories ({categories.length})
            </Label>
            {categories.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No categories created yet.
              </p>
            ) : (
              <div className="divide-y rounded-lg border">
                {categories.map((cat) => {
                  const isEditing = editingId === cat.id;

                  return (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between gap-3 p-3 transition-colors hover:bg-muted/30"
                    >
                      {isEditing ? (
                        <div className="flex flex-1 items-center gap-2">
                          <Input
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            disabled={isPending}
                            className="h-8 text-sm"
                            autoFocus
                          />
                          <Button
                            size="sm"
                            onClick={() => handleSaveEdit(cat.id)}
                            disabled={isPending || !editingName.trim()}
                            className="h-8 gap-1"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleCancelEdit}
                            disabled={isPending}
                            className="h-8"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`text-sm font-medium truncate ${
                                !cat.is_active ? 'text-muted-foreground line-through' : ''
                              }`}
                            >
                              {cat.name}
                            </span>
                            {cat.is_active ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                                <CheckCircle className="h-3 w-3" /> Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-destructive">
                                <XCircle className="h-3 w-3" /> Inactive
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              variant="outline"
                              size="icon-xs"
                              title="Edit Category Name"
                              onClick={() => handleStartEdit(cat)}
                              disabled={isPending}
                            >
                              <Edit2 className="h-3 w-3" />
                            </Button>
                            <Button
                              variant={cat.is_active ? 'outline' : 'default'}
                              size="xs"
                              className="gap-1 text-xs"
                              onClick={() => handleToggle(cat.id, cat.is_active)}
                              disabled={isPending}
                              title={cat.is_active ? 'Deactivate Category' : 'Activate Category'}
                            >
                              <Power className="h-3 w-3" />
                              {cat.is_active ? 'Disable' : 'Enable'}
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Done
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
