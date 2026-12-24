'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { dbError } from '@/lib/action-result';
import { getStaff } from '@/lib/auth';
import { loadReceipt, type ReceiptData } from '@/lib/receipt';
import { createClient } from '@/lib/supabase/server';
import type { PosCustomer } from './types';

const checkoutSchema = z.object({
  items: z.array(z.object({ product_id: z.uuid(), qty: z.number().int().min(1).max(1000) })).min(1, 'The bill is empty').max(100, 'A bill can have up to 100 different items'),
  method: z.enum(['cash', 'card', 'online', 'credit']),
  discount_paisa: z.number().int().nonnegative(),
  /** Cash handed over, or the part paid now on a credit sale. */
  tendered_paisa: z.number().int().nonnegative().nullable(),
  customer_id: z.uuid().nullable(),
  idempotency_key: z.uuid(),
});

export type CheckoutPayload = z.infer<typeof checkoutSchema>;
export type CheckoutResult = { error: string } | { receipt: ReceiptData | null; invoiceNo: string };

export async function checkoutSale(payload: CheckoutPayload): Promise<CheckoutResult> {
  if (!(await getStaff())) return { error: 'You have been signed out. Sign in again to continue.' };
  const parsed = checkoutSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const p = parsed.data;
  if (p.method === 'credit' && !p.customer_id) return { error: 'Choose a customer to sell on credit.' };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_sale', {
    p_items: p.items,
    p_payment_method: p.method === 'credit' ? 'cash' : p.method,
    p_discount_paisa: p.discount_paisa,
    p_idempotency_key: p.idempotency_key,
    p_customer_id: p.customer_id,
    p_tendered_paisa: p.method === 'credit' ? (p.tendered_paisa ?? 0) : p.method === 'cash' ? p.tendered_paisa : null,
  });
  if (error) return { error: dbError(error) };

  revalidatePath('/pos');
  return { receipt: await loadReceipt(supabase, data.sale_id), invoiceNo: data.invoice_no };
}

const customerSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name').max(120),
  phone: z.string().trim().max(30).transform((v) => v || null),
});

export async function addCustomer(data: FormData): Promise<{ error?: string; customer?: PosCustomer }> {
  if (!(await getStaff())) return { error: 'You have been signed out. Sign in again to continue.' };
  const parsed = customerSchema.safeParse({ name: data.get('name'), phone: data.get('phone') ?? '' });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: customer, error } = await supabase.from('customers').insert(parsed.data).select('id, name, phone').single();
  if (error) return { error: dbError(error) };
  revalidatePath('/pos');
  return { customer };
}
