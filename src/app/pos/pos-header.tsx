import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LogoutButton } from '@/components/logout-button';

interface PosHeaderProps {
  businessName: string;
  userName: string;
  userRole: string;
}

export function PosHeader({ businessName, userName, userRole }: PosHeaderProps) {
  return (
    <header className="border-b bg-background px-6 py-4">
      <div className="mx-auto flex max-w-7xl items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">{businessName}</h1>
          <p className="text-xs text-muted-foreground">Terminal Checkout &amp; Sales</p>
        </div>
        <div className="flex items-center gap-4">
          {userRole === 'admin' && (
            <Link href="/admin/users">
              <Button variant="outline" size="sm">Admin Console</Button>
            </Link>
          )}
          <span className="text-sm text-muted-foreground">
            User: <strong className="text-foreground">{userName}</strong>
            <Badge variant="secondary" className="ml-2 uppercase">{userRole}</Badge>
          </span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}

export default PosHeader;
