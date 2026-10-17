'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createUserSchema, toggleUserStatusSchema } from '@/lib/validations/auth';

async function verifyAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Unauthorized');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'admin' || !profile.is_active) {
    throw new Error('Forbidden: Admin access required');
  }

  return user;
}

export async function createCashier(formData: FormData) {
  await verifyAdmin();

  const rawData = {
    email: formData.get('email'),
    password: formData.get('password'),
    fullName: formData.get('fullName'),
    role: formData.get('role') || 'cashier',
  };

  const parsed = createUserSchema.safeParse(rawData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Validation failed' };
  }

  const adminClient = createAdminClient();
  const { data, error } = await adminClient.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.fullName,
      role: parsed.data.role,
    },
  });

  if (error) {
    return { error: error.message };
  }

  // Ensure profile is correctly set if trigger didn't pick up metadata
  if (data.user) {
    await adminClient
      .from('profiles')
      .upsert({
        id: data.user.id,
        full_name: parsed.data.fullName,
        role: parsed.data.role,
        is_active: true,
        updated_at: new Date().toISOString(),
      });
  }

  revalidatePath('/admin/users');
  return { success: true };
}

export async function toggleUserStatus(userId: string, isActive: boolean) {
  const currentAdmin = await verifyAdmin();

  if (currentAdmin.id === userId && !isActive) {
    return { error: 'You cannot deactivate your own admin account.' };
  }

  const parsed = toggleUserStatusSchema.safeParse({ userId, isActive });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid parameters' };
  }

  const adminClient = createAdminClient();
  const { error } = await adminClient
    .from('profiles')
    .update({
      is_active: parsed.data.isActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', parsed.data.userId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/admin/users');
  return { success: true };
}
