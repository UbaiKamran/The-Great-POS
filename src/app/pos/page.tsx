import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PosHeader } from './pos-header';
import PosUI from './PosUI';

export const dynamic = 'force-dynamic';

export default async function PosPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, is_active')
    .eq('id', user.id)
    .single();
  if (!profile || !profile.is_active) redirect('/login?error=inactive');

  const { data: settings } = await supabase
    .from('settings')
    .select('business_name, currency, tax_rate_bps')
    .single();

  const { data: products } = await supabase
    .from('products')
    .select('id, name, barcode, price_paisa, stock_qty, category_id, is_active')
    .eq('is_active', true);

  return (
    <div className="min-h-screen bg-muted/20">
      <PosHeader
        businessName={settings?.business_name || 'POS Register'}
        userName={profile.full_name}
        userRole={profile.role}
      />
      <PosUI
        userName={profile.full_name}
        userRole={profile.role}
        businessName={settings?.business_name || 'POS Register'}
        currency={settings?.currency || 'PKR'}
        taxRateBps={settings?.tax_rate_bps ?? 0}
        products={products ?? []}
      />
    </div>
  );
}
