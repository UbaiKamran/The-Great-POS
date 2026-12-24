'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, ReceiptText, Store } from 'lucide-react';
import { cn } from 'cn';
import { LogoutButton } from '@/components/logout-button';

interface PosHeaderProps {
  businessName: string;
  userName: string;
  isAdmin: boolean;
}

export function PosHeader({ businessName, userName, isAdmin }: PosHeaderProps) {
  const pathname = usePathname();
  const links = [
    { href: '/pos', label: 'Register', icon: Store, active: pathname === '/pos' },
    { href: '/pos/sales', label: 'My sales', icon: ReceiptText, active: pathname.startsWith('/pos/sales') },
    ...(isAdmin ? [{ href: '/admin', label: 'Back office', icon: LayoutDashboard, active: false }] : []),
  ];
  return (
    <header className="flex h-14 shrink-0 items-center gap-4 bg-sidebar px-4 text-sidebar-foreground print:hidden">
      <p className="hidden min-w-0 truncate font-heading font-semibold md:block">{businessName}</p>
      <nav aria-label="Register" className="flex gap-1 md:ml-4">
        {links.map(({ href, label, icon: Icon, active }) => (
          <Link key={href} href={href} aria-current={active ? 'page' : undefined}
            className={cn('flex h-11 items-center gap-2 rounded-lg px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-current',
              active ? 'bg-sidebar-accent font-medium' : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground')}>
            <Icon className={cn('size-4', active && 'text-cta')} aria-hidden="true" />
            <span className="hidden sm:inline">{label}</span>
            <span className="sr-only sm:hidden">{label}</span>
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <span className="truncate text-sm">{userName}</span>
        <LogoutButton onDark />
      </div>
    </header>
  );
}
