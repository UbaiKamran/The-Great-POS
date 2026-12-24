import type { Metadata } from 'next';
import { BrandMark } from '@/components/brand-mark';
import { LoginForm } from './login-form';
import { SampleReceipt } from './sample-receipt';

export const metadata: Metadata = { title: 'Sign in' };
export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <BrandMark />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-4xl font-semibold tracking-tight">Open the shop.</h1>
          <p className="mt-2 mb-8 text-muted-foreground">Sign in to your register and reports.</p>
          <LoginForm demo={process.env.DEMO_MODE === 'true'}
            initialError={error === 'inactive' ? 'This account is blocked. Ask your store admin for access.' : undefined} />
        </div>
      </section>
      <SampleReceipt />
    </main>
  );
}
