import type { Metadata } from 'next';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { Register } from './register';
import type { PosCustomer, PosProduct } from './types';

export const metadata: Metadata = { title: 'Register' };

export default async function PosPage() {
  const staff = await requireStaff();
  const supabase = await createClient();
  const [{ data: settings }, { data: products, error }, { data: customers }] = await Promise.all([
    supabase.from('settings').select('currency, tax_rate_bps').eq('id', 1).maybeSingle(),
    supabase.rpc('pos_catalog'),
    supabase.from('customers').select('id, name, phone').eq('is_active', true).order('name').limit(1000),
  ]);
  if (error) throw new Error(error.message);
  return (
    <Register
      products={products as PosProduct[]}
      customers={(customers ?? []) as PosCustomer[]}
      currency={settings?.currency ?? 'PKR'}
      taxRateBps={settings?.tax_rate_bps ?? 0}
      isAdmin={staff.role === 'admin'}
    />
  );
}
