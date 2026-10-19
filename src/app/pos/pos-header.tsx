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
    <header className="border-b border-border bg-card px-6 py-3">
      <div className="mx-auto flex max-w-7xl items-center justify-between">
        <div>
          <h1
            className="text-xl font-semibold text-foreground"
            style={{ fontFamily: 'var(--font-rubik, system-ui, sans-serif)' }}
          >
            {businessName}
          </h1>
          <p className="text-xs text-muted-foreground">Terminal Checkout &amp; Sales</p>
        </div>
        <div className="flex items-center gap-3">
          {userRole === 'admin' && (
            <Link href="/admin/users">
              <Button variant="outline" size="sm" className="h-9">
                Admin Console
              </Button>
            </Link>
          )}
          <span className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{userName}</span>
            <Badge
              variant="secondary"
              className="ml-2 uppercase text-xs tracking-wide"
            >
              {userRole}
            </Badge>
          </span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}

export default PosHeader;
