'use server';

import { revalidatePath } from 'next/cache';
import { adminAction } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { createUserSchema, toggleUserStatusSchema } from '@/lib/validations/auth';

export async function createStaff(formData: FormData) {
  await adminAction();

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
    user_metadata: { full_name: parsed.data.fullName },
    // Only the server can set app_metadata, so roles cannot be faked at sign-up.
    app_metadata: { role: parsed.data.role },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.user) {
    const { error: profileError } = await adminClient
      .from('profiles')
      .upsert({
        id: data.user.id,
        full_name: parsed.data.fullName,
        role: parsed.data.role,
        is_active: true,
        updated_at: new Date().toISOString(),
      });
    if (profileError) return { error: 'The login was created but its role could not be saved. Try again from this list.' };
  }

  revalidatePath('/admin/users');
  return { success: true as const };
}

export async function toggleUserStatus(userId: string, isActive: boolean) {
  const { staff } = await adminAction();

  if (staff.id === userId && !isActive) {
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
  return { success: true as const };
}
