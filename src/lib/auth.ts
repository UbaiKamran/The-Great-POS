import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export interface Staff {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'cashier';
}

/** The signed-in, active staff member, or null. Cached per request. */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, is_active')
    .eq('id', user.id)
    .single();
  if (!profile?.is_active) return null;
  return { id: user.id, email: user.email ?? '', fullName: profile.full_name, role: profile.role };
});

/** For pages: sends anyone else away. */
export async function requireStaff(): Promise<Staff> {
  return (await getStaff()) ?? redirect('/login');
}

export async function requireAdmin(): Promise<Staff> {
  const staff = await requireStaff();
  if (staff.role !== 'admin') redirect('/pos');
  return staff;
}

/** For server actions: throws instead of redirecting. */
export async function adminAction() {
  const staff = await getStaff();
  if (staff?.role !== 'admin') throw new Error('Forbidden: admin access required');
  return { supabase: await createClient(), staff };
}
