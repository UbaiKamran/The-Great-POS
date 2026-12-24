import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="py-24 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">The link may be old, or you may not have access to it.</p>
      <Link href="/" className={buttonVariants()}>Go to the home page</Link>
    </div>
  );
}
