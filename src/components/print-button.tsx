'use client';

import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PrintButton({ label = 'Print', variant = 'outline', className }: { label?: string; variant?: 'outline' | 'default'; className?: string }) {
  return (
    <Button type="button" variant={variant} className={className} onClick={() => window.print()}>
      <Printer aria-hidden="true" />
      {label}
    </Button>
  );
}
