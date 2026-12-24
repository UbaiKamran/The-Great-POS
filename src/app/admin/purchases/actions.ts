'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { dbError, type ActionResult } from '@/lib/action-result';
import { adminAction } from '@/lib/auth';
import { purchaseSchema } from '@/lib/validations/back-office';

export async function createPurchase(payload: unknown): Promise<ActionResult> {
  const { supabase } = await adminAction();
  const parsed = purchaseSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const p = parsed.data;
  const { data, error } = await supabase.rpc('create_purchase', {
    p_supplier_id: p.supplier_id,
    p_items: p.items.map((i) => ({ product_id: i.product_id, qty: i.qty, unit_cost_paisa: i.cost })),
    p_discount_paisa: p.discount,
    p_paid_paisa: p.paid,
    p_payment_method: p.method,
    p_bill_no: p.bill_no,
    p_note: p.note,
    p_idempotency_key: p.idempotency_key,
  });
  if (error) return { error: dbError(error) };
  revalidatePath('/admin', 'layout');
  return { success: true, id: data as string };
}

export async function cancelPurchase(data: FormData): Promise<ActionResult> {
  const { supabase } = await adminAction();
  const id = z.uuid().safeParse(data.get('id'));
  if (!id.success) return { error: 'Purchase not found' };
  const { error } = await supabase.rpc('cancel_purchase', { p_purchase_id: id.data });
  if (error) return { error: dbError(error) };
  revalidatePath('/admin', 'layout');
  return { success: true };
}
