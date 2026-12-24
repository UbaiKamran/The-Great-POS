import { CircleAlert } from 'lucide-react';
import { cn } from 'cn';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

interface FieldProps extends React.ComponentProps<'input'> {
  label: string;
  name: string;
  hint?: string;
}

export function Field({ label, name, hint, id = name, className, ...props }: FieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={name} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      {hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select className={cn('h-10 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50', className)} {...props} />
  );
}

export function SelectField({ label, name, id = name, className, ...props }: React.ComponentProps<'select'> & { label: string; name: string }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect id={id} name={name} {...props} />
    </div>
  );
}

export function MethodField({ label = 'Payment method' }: { label?: string }) {
  return (
    <SelectField label={label} name="method" defaultValue="cash">
      <option value="cash">Cash</option>
      <option value="card">Card</option>
      <option value="online">Online</option>
    </SelectField>
  );
}
