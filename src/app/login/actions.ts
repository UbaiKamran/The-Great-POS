'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { loginSchema } from '@/lib/validations/auth';

async function signIn(email: string, password: string): Promise<{ error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === 'invalid_credentials') return { error: 'That email or password is not right.' };
    console.error('Sign-in error:', error.message);
    return { error: 'Could not sign in right now. Please try again.' };
  }

  const { data: profile } = await supabase.from('profiles').select('role, is_active').eq('id', data.user.id).single();
  if (!profile?.is_active) {
    await supabase.auth.signOut();
    return { error: 'This account is blocked. Ask your store admin for access.' };
  }
  redirect(profile.role === 'admin' ? '/admin' : '/pos');
}

export async function login(formData: FormData) {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return signIn(parsed.data.email, parsed.data.password);
}

/** One-click demo access. Credentials stay on the server, and only when DEMO_MODE is on. */
export async function demoLogin(role: string) {
  if (process.env.DEMO_MODE !== 'true') return { error: 'Demo access is turned off.' };
  const prefix = z.enum(['admin', 'cashier']).parse(role) === 'admin' ? 'SEED_ADMIN' : 'SEED_CASHIER';
  const email = process.env[`${prefix}_EMAIL`];
  const password = process.env[`${prefix}_PASSWORD`];
  if (!email || !password) return { error: 'The demo accounts are not set up.' };
  return signIn(email, password);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
