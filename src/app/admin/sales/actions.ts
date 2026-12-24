'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { dbError, type ActionResult } from '@/lib/action-result';
import { adminAction } from '@/lib/auth';

const reverseSchema = z.object({
  id: z.uuid(),
  kind: z.enum(['voided', 'refunded']),
  reason: z.string().trim().min(3, 'Write a short reason').max(255),
});

export async function reverseSale(data: FormData): Promise<ActionResult> {
  const { supabase } = await adminAction();
  const parsed = reverseSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { id, kind, reason } = parsed.data;
  const { error } = await supabase.rpc('reverse_sale', { p_sale_id: id, p_kind: kind, p_reason: reason });
  if (error) return { error: dbError(error) };
  revalidatePath('/admin', 'layout');
  return { success: true };
}
