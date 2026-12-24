'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { dbError, type ActionResult } from '@/lib/action-result';
import { adminAction } from '@/lib/auth';
import { partyPaymentSchema, partySchema } from '@/lib/validations/back-office';

const kindSchema = z.enum(['customer', 'supplier']);
const tableFor = (kind: 'customer' | 'supplier') => (kind === 'customer' ? 'customers' : 'suppliers');

export async function saveParty(kind: string, data: FormData): Promise<ActionResult> {
  const { supabase } = await adminAction();
  const party = kindSchema.parse(kind);
  const parsed = partySchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { id, contact_person, ...common } = parsed.data;
  const values = party === 'supplier' ? { ...common, contact_person } : common;
  const table = supabase.from(tableFor(party));
  const { error } = id
    ? await table.update({ ...values, updated_at: new Date().toISOString() }).eq('id', id)
    : await table.insert(values);
  if (error) return { error: dbError(error) };
  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function setPartyActive(kind: string, id: string, active: boolean): Promise<ActionResult> {
  const { supabase } = await adminAction();
  const { error } = await supabase
    .from(tableFor(kindSchema.parse(kind)))
    .update({ is_active: z.boolean().parse(active), updated_at: new Date().toISOString() })
    .eq('id', z.uuid().parse(id));
  if (error) return { error: dbError(error) };
  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function recordPartyPayment(kind: string, data: FormData): Promise<ActionResult> {
  const { supabase } = await adminAction();
  const parsed = partyPaymentSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { party_id, amount, method, note } = parsed.data;
  const { error } = await supabase.rpc('record_party_payment', {
    p_party: kindSchema.parse(kind), p_party_id: party_id, p_amount_paisa: amount, p_method: method, p_note: note,
  });
  if (error) return { error: dbError(error) };
  revalidatePath('/admin', 'layout');
  return { success: true };
}
