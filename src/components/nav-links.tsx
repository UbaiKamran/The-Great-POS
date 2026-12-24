'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeftRight, BarChart3, HandCoins, LayoutDashboard, Package, ReceiptText,
  Settings, ShoppingBasket, Store, Truck, UserCog, Users,
} from 'lucide-react';
import { cn } from 'cn';

const GROUPS = [
  { title: 'Overview', links: [
    { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/reports', label: 'Reports', icon: BarChart3 },
  ] },
  { title: 'Selling', links: [
    { href: '/admin/sales', label: 'Sales', icon: ReceiptText },
    { href: '/admin/customers', label: 'Customers', icon: Users },
  ] },
  { title: 'Buying & stock', links: [
    { href: '/admin/purchases', label: 'Purchases', icon: ShoppingBasket },
    { href: '/admin/suppliers', label: 'Suppliers', icon: Truck },
    { href: '/admin/products', label: 'Products', icon: Package },
    { href: '/admin/stock', label: 'Stock history', icon: ArrowLeftRight },
    { href: '/admin/expenses', label: 'Expenses', icon: HandCoins },
  ] },
  { title: 'Setup', links: [
    { href: '/admin/users', label: 'Staff', icon: UserCog },
    { href: '/admin/settings', label: 'Shop settings', icon: Settings },
  ] },
];

export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="space-y-5">
      <Link href="/pos" onClick={onNavigate}
        className="flex h-11 items-center justify-center gap-2 rounded-lg bg-cta text-sm font-semibold text-cta-foreground transition-colors hover:bg-cta-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-foreground">
        <Store className="size-4" aria-hidden="true" />
        Open register
      </Link>
      {GROUPS.map((group) => (
        <div key={group.title}>
          <p className="mb-1 px-3 text-xs text-sidebar-foreground/60">{group.title}</p>
          <ul>
            {group.links.map(({ href, label, icon: Icon }) => {
              const active = href === '/admin' ? pathname === href : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link href={href} onClick={onNavigate} aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-sidebar-foreground',
                      active ? 'bg-sidebar-accent font-medium text-sidebar-foreground' : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground'
                    )}>
                    <Icon className={cn('size-4', active && 'text-cta')} aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
