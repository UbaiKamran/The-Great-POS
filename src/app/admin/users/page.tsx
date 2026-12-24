import { PageHeader } from '@/components/page-header';
import { Panel } from '@/components/panel';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AddStaff } from './add-staff';
import { StaffTable } from './staff-table';

export default async function StaffPage() {
  const me = await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from('profiles')
    .select('id, full_name, role, is_active, created_at').order('is_active', { ascending: false }).order('full_name');
  if (error) throw new Error(error.message);
  return (
    <>
      <PageHeader title="Staff" description="Admins see everything. Cashiers can sell and see their own sales."><AddStaff /></PageHeader>
      <Panel flush><StaffTable staff={data} currentUserId={me.id} /></Panel>
    </>
  );
}
