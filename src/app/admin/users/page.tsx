import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { LogoutButton } from '@/components/logout-button';
import { AdminNav } from '@/components/admin-nav';
import { UserManagementClient } from './user-management-client';

export const dynamic = 'force-dynamic';


export default async function AdminUsersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: currentProfile } = await supabase
    .from('profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .single();

  if (!currentProfile || currentProfile.role !== 'admin' || !currentProfile.is_active) {
    redirect('/pos');
  }

  const { data: users, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, is_active, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load users: ${error.message}`);
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="border-b bg-background px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">POS Admin Console</h1>
            <p className="text-xs text-muted-foreground">User Management & Permissions</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-muted-foreground">
              Admin: <strong className="text-foreground">{user.email}</strong>
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <AdminNav />
      <main className="mx-auto max-w-6xl p-6">
        <UserManagementClient users={users || []} currentUserId={user.id} />
      </main>
    </div>
  );
}
