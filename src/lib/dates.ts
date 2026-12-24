const TIME_ZONE = 'Asia/Karachi';

const isoDay = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE });
const dayFormat = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric', month: 'short', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit' });

/** Today in Karachi as YYYY-MM-DD. */
export const today = () => isoDay.format(new Date());

export const formatDate = (iso: string) => dayFormat.format(new Date(iso));
// Newer ICU versions put a narrow no-break space before AM/PM; normalise it.
export const formatTime = (iso: string) => timeFormat.format(new Date(iso)).replace(/\u202f/g, ' ');
export const formatDateTime = (iso: string) => `${formatDate(iso)}, ${formatTime(iso)}`;

/** Calendar arithmetic on YYYY-MM-DD strings, free of time zones. */
export function addDays(day: string, days: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function addMonths(day: string, months: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay))).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/** Accepts a query-string value only if it is a real date. */
export function parseDay(value: string | undefined): string | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const d = new Date(`${value}T00:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().startsWith(value) ? value : undefined;
}
