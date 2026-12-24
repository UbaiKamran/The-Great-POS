import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { PosHeader } from './pos-header';

export const dynamic = 'force-dynamic';

export default async function PosLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const supabase = await createClient();
  const { data: settings } = await supabase.from('settings').select('business_name').eq('id', 1).maybeSingle();
  return (
    <div className="flex min-h-dvh flex-col">
      <PosHeader businessName={settings?.business_name ?? 'Register'} userName={staff.fullName} isAdmin={staff.role === 'admin'} />
      {children}
    </div>
  );
}
