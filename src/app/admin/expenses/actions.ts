'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { dbError, type ActionResult } from '@/lib/action-result';
import { adminAction } from '@/lib/auth';
import { expenseSchema } from '@/lib/validations/back-office';

export async function addExpense(data: FormData): Promise<ActionResult> {
  const { supabase, staff } = await adminAction();
  const parsed = expenseSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { amount, ...rest } = parsed.data;
  const { error } = await supabase.from('expenses').insert({ ...rest, amount_paisa: amount, created_by: staff.id });
  if (error) return { error: dbError(error) };
  revalidatePath('/admin', 'layout');
  return { success: true };
}

/** Removes an expense from the books. The row is kept, marked inactive. */
export async function removeExpense(data: FormData): Promise<ActionResult> {
  const { supabase } = await adminAction();
  const id = z.uuid().safeParse(data.get('id'));
  if (!id.success) return { error: 'Expense not found' };
  const { error } = await supabase.from('expenses').update({ is_active: false }).eq('id', id.data);
  if (error) return { error: dbError(error) };
  revalidatePath('/admin', 'layout');
  return { success: true };
}
