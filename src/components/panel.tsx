import { cn } from 'cn';

interface PanelProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  /** Set for tables and lists that run edge to edge. */
  flush?: boolean;
  children: React.ReactNode;
}

export function Panel({ title, description, action, className, flush, children }: PanelProps) {
  return (
    <section className={cn('min-w-0 overflow-hidden rounded-xl border bg-card', className)}>
      {title && (
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 pt-4 pb-3">
          <div>
            <h2 className="text-base font-semibold">{title}</h2>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={flush ? undefined : cn('px-5 pb-5', !title && 'pt-5')}>{children}</div>
    </section>
  );
}
