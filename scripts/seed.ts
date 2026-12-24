/**
 * Creates the first admin and cashier accounts and a default settings row.
 * Safe to run again: existing accounts and settings are left alone.
 * Usage: npx tsx --env-file=.env.local scripts/seed.ts
 */
import { createClient } from '@supabase/supabase-js';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing from the environment.`);
  return value;
}

const db = createClient(required('NEXT_PUBLIC_SUPABASE_URL'), required('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function ensureUser(role: 'admin' | 'cashier') {
  const prefix = `SEED_${role.toUpperCase()}`;
  const email = required(`${prefix}_EMAIL`);
  const full_name = process.env[`${prefix}_NAME`] || (role === 'admin' ? 'Store Owner' : 'Store Cashier');

  const { data, error } = await db.auth.admin.createUser({
    email,
    password: required(`${prefix}_PASSWORD`),
    email_confirm: true,
    user_metadata: { full_name },
    app_metadata: { role },
  });
  if (error?.code === 'email_exists') {
    console.log(`${role}: ${email} already exists, left unchanged`);
    return;
  }
  if (error) throw error;

  const { error: profileError } = await db.from('profiles').upsert({ id: data.user.id, full_name, role, is_active: true });
  if (profileError) throw profileError;
  console.log(`${role}: created ${email}`);
}

async function main() {
  await ensureUser('admin');
  await ensureUser('cashier');
  const { error } = await db.from('settings').upsert(
    {
      id: 1,
      business_name: process.env.NEXT_PUBLIC_BRAND_NAME || 'My Store',
      receipt_footer: 'Thank you for shopping with us!',
    },
    { onConflict: 'id', ignoreDuplicates: true }
  );
  if (error) throw error;
  console.log('Settings ready');
}

main().catch((e) => {
  console.error('Seed failed:', e.message ?? e);
  process.exit(1);
});
