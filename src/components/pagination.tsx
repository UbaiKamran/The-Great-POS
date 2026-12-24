import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

interface PaginationProps {
  page: number;
  pageSize: number;
  count: number;
  /** Current query, kept when the page changes. */
  params: Record<string, string | undefined>;
  noun: string;
}

export function pageNumber(value: string | undefined): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n < 100_000 ? n : 1;
}

export function queryString(params: Record<string, string | undefined>): string {
  return '?' + new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1])).toString();
}

export function Pagination({ page, pageSize, count, params, noun }: PaginationProps) {
  if (count === 0) return null;
  const pages = Math.ceil(count / pageSize);
  const link = (to: number, label: string, enabled: boolean) => enabled
    ? <Link href={queryString({ ...params, page: String(to) })} className={buttonVariants({ variant: 'outline', size: 'sm' })}>{label}</Link>
    : <span aria-disabled="true" className={buttonVariants({ variant: 'outline', size: 'sm', className: 'pointer-events-none opacity-50' })}>{label}</span>;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4 border-t px-5 py-3 text-sm text-muted-foreground">
      <p className="tabular-nums">
        {((page - 1) * pageSize + 1).toLocaleString('en-US')} to {Math.min(page * pageSize, count).toLocaleString('en-US')} of {count.toLocaleString('en-US')} {noun}
      </p>
      <div className="flex gap-2">{link(page - 1, 'Previous', page > 1)}{link(page + 1, 'Next', page < pages)}</div>
    </nav>
  );
}
