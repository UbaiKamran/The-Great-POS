'use client';

import { useState, useTransition } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { FormError } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { demoLogin, login } from './actions';

export function LoginForm({ demo, initialError }: { demo: boolean; initialError?: string }) {
  const [error, setError] = useState(initialError);
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<{ error: string } | undefined>) {
    setError(undefined);
    startTransition(async () => setError((await action())?.error));
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    run(() => login(data));
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-5">
        <FormError message={error} />
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required autoComplete="username" autoFocus className="h-12" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input id="password" name="password" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" className="h-12 pr-12" />
            <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
              {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
        <Button type="submit" variant="cta" disabled={isPending} className="h-12 w-full text-base">{isPending ? 'Signing in…' : 'Sign in'}</Button>
      </form>
      {demo ? (
        <div className="mt-8 border-t border-dashed border-input pt-6">
          <p className="mb-3 text-sm text-muted-foreground">Just looking? Try the demo shop.</p>
          <div className="grid grid-cols-2 gap-3">
            <Button type="button" variant="outline" size="lg" disabled={isPending} onClick={() => run(() => demoLogin('admin'))}>As the owner</Button>
            <Button type="button" variant="outline" size="lg" disabled={isPending} onClick={() => run(() => demoLogin('cashier'))}>As a cashier</Button>
          </div>
        </div>
      ) : <p className="mt-6 text-sm text-muted-foreground">No account? Ask your store admin to add you.</p>}
    </>
  );
}
