'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function AdminError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-semibold">This page could not load</h1>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">Check your internet connection, then try again.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
