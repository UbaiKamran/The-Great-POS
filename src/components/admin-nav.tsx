'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Package, Users, ShoppingCart } from 'lucide-react';
import { cn } from 'cn';

export function AdminNav() {
  const pathname = usePathname();

  const links = [
    {
      href: '/admin/products',
      label: 'Products & Inventory',
      icon: Package,
      active: pathname.startsWith('/admin/products'),
    },
    {
      href: '/admin/users',
      label: 'Staff Accounts',
      icon: Users,
      active: pathname.startsWith('/admin/users'),
    },
    {
      href: '/pos',
      label: 'POS Register',
      icon: ShoppingCart,
      active: pathname === '/pos',
    },
  ];

  return (
    <nav className="flex items-center gap-1 border-b bg-background px-6 pt-2">
      <div className="mx-auto flex w-full max-w-6xl gap-2">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors',
                link.active
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:border-muted hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4" />
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
