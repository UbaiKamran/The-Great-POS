import Link from 'next/link';
import { cn } from 'cn';

interface SegmentedLinksProps {
  label: string;
  options: { key: string; label: string; href: string }[];
  active?: string;
}

export function SegmentedLinks({ label, options, active }: SegmentedLinksProps) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full overflow-x-auto rounded-lg border bg-card p-1">
      {options.map((o) => (
        <Link key={o.key} href={o.href} scroll={false} aria-current={o.key === active ? 'true' : undefined}
          className={cn(
            'flex h-8 items-center rounded-md px-3 text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-ring',
            o.key === active ? 'bg-primary font-medium text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
          )}>
          {o.label}
        </Link>
      ))}
    </div>
  );
}
