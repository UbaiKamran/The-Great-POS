import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { LogoutButton } from '@/components/logout-button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';


export default async function PosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, is_active')
    .eq('id', user.id)
    .single();

  if (!profile || !profile.is_active) {
    redirect('/login?error=inactive');
  }

  const { data: settings } = await supabase
    .from('settings')
    .select('business_name, currency, tax_rate_bps')
    .single();

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="border-b bg-background px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">{settings?.business_name || 'POS Register'}</h1>
            <p className="text-xs text-muted-foreground">Terminal Checkout & Sales</p>
          </div>
          <div className="flex items-center gap-4">
            {profile.role === 'admin' && (
              <Link href="/admin/users">
                <Button variant="outline" size="sm">Admin Console</Button>
              </Link>
            )}
            <span className="text-sm text-muted-foreground">
              User: <strong className="text-foreground">{profile.full_name}</strong>
              <Badge variant="secondary" className="ml-2 uppercase">
                {profile.role}
              </Badge>
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-6">
        <Card>
          <CardHeader>
            <CardTitle>POS Terminal Active</CardTitle>
            <CardDescription>
              Phase 1 foundation operational. Ready for Phase 2 checkout and inventory workflows.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              Signed in as <strong>{profile.full_name}</strong> ({profile.role}).
            </p>
            <p>
              Base currency: <strong>{settings?.currency || 'PKR'}</strong> | Tax rate:{' '}
              <strong>{(settings?.tax_rate_bps ?? 0) / 100}%</strong>
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
