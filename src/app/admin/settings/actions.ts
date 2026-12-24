'use server';

import { revalidatePath } from 'next/cache';
import { dbError, type ActionResult } from '@/lib/action-result';
import { adminAction } from '@/lib/auth';
import { settingsSchema } from '@/lib/validations/back-office';

export async function saveSettings(data: FormData): Promise<ActionResult> {
  const { supabase } = await adminAction();
  const parsed = settingsSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { tax_percent, ...rest } = parsed.data;
  const { error } = await supabase.from('settings').upsert({
    id: 1, ...rest, tax_rate_bps: Math.round(tax_percent * 100), updated_at: new Date().toISOString(),
  });
  if (error) return { error: dbError(error) };
  revalidatePath('/', 'layout');
  return { success: true };
}
