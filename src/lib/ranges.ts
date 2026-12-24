import { addDays, addMonths, daysBetween, today } from './dates';

export type Bucket = 'hour' | 'day' | 'month' | 'year';

export interface DateRange {
  from: string;
  to: string;
  bucket: Bucket;
  /** Earlier period to compare against, when a fair one exists. */
  previous?: { from: string; to: string; label: string };
}

export const RANGE_OPTIONS = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: '12m', label: '12 months' },
  { key: '5y', label: '5 years' },
] as const;

export type RangeKey = (typeof RANGE_OPTIONS)[number]['key'];

export function isRangeKey(value: string | undefined): value is RangeKey {
  return RANGE_OPTIONS.some((o) => o.key === value);
}

export function resolveRange(key: RangeKey): DateRange {
  const to = today();
  switch (key) {
    case 'today': {
      const yesterday = addDays(to, -1);
      return { from: to, to, bucket: 'hour', previous: { from: yesterday, to: yesterday, label: 'yesterday' } };
    }
    case '7d':
      return { from: addDays(to, -6), to, bucket: 'day', previous: { from: addDays(to, -13), to: addDays(to, -7), label: 'previous 7 days' } };
    case '30d':
      return { from: addDays(to, -29), to, bucket: 'day', previous: { from: addDays(to, -59), to: addDays(to, -30), label: 'previous 30 days' } };
    case '12m': {
      const from = addMonths(`${to.slice(0, 7)}-01`, -11);
      return { from, to, bucket: 'month', previous: { from: addMonths(from, -12), to: addMonths(to, -12), label: 'previous 12 months' } };
    }
    case '5y':
      return { from: `${Number(to.slice(0, 4)) - 4}-01-01`, to, bucket: 'year' };
  }
}

/** Picks a readable bucket for a custom date range. */
export function bucketFor(from: string, to: string): Bucket {
  const days = daysBetween(from, to) + 1;
  if (days <= 1) return 'hour';
  if (days <= 62) return 'day';
  return days <= 1100 ? 'month' : 'year';
}

/** Buckets arrive as Karachi wall-clock times, so format them as UTC. */
export function bucketLabel(iso: string, bucket: Bucket): string {
  const d = new Date(`${iso.slice(0, 19)}Z`);
  if (bucket === 'hour') {
    const h = d.getUTCHours();
    return `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
  }
  if (bucket === 'year') return String(d.getUTCFullYear());
  return d.toLocaleDateString('en-GB', bucket === 'month'
    ? { month: 'short', year: '2-digit', timeZone: 'UTC' }
    : { day: 'numeric', month: 'short', timeZone: 'UTC' });
}
