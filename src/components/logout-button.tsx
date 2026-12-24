'use client';

import { useTransition } from 'react';
import { LogOut } from 'lucide-react';
import { cn } from 'cn';
import { logout } from '@/app/login/actions';

export function LogoutButton({ onDark = false }: { onDark?: boolean }) {
  const [isPending, startTransition] = useTransition();
  return (
    <button type="button" title="Sign out" aria-label="Sign out" disabled={isPending}
      onClick={() => startTransition(() => logout())}
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-current disabled:opacity-50',
        onDark ? 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      )}>
      <LogOut className="size-4" aria-hidden="true" />
    </button>
  );
}
