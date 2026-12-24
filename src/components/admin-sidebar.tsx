'use client';

import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandMark } from '@/components/brand-mark';
import { LogoutButton } from '@/components/logout-button';
import { NavLinks } from '@/components/nav-links';
import { cn } from 'cn';

export function AdminSidebar({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  return (
    <aside className="bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col print:hidden">
      <div className="flex h-16 shrink-0 items-center justify-between px-4 lg:px-5">
        <BrandMark onDark />
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}
          className="grid size-11 place-items-center rounded-lg hover:bg-sidebar-accent lg:hidden">
          {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
        </button>
      </div>
      <div className={cn('flex-1 flex-col lg:flex lg:min-h-0', open ? 'flex' : 'hidden')}>
        <div className="flex-1 overflow-y-auto px-3 pt-2 pb-6">
          <NavLinks onNavigate={() => setOpen(false)} />
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-sidebar-border px-5 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="truncate text-xs text-sidebar-foreground/60">{email}</p>
          </div>
          <LogoutButton onDark />
        </div>
      </div>
    </aside>
  );
}
