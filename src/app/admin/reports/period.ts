import { addDays, addMonths, parseDay, today } from '@/lib/dates';

export type ReportParams = { from?: string; to?: string };

export function reportPresets() {
  const now = today();
  const month = `${now.slice(0, 7)}-01`;
  const year = Number(now.slice(0, 4));
  return [
    { key: 'today', label: 'Today', from: now, to: now },
    { key: 'month', label: 'This month', from: month, to: now },
    { key: 'last-month', label: 'Last month', from: addMonths(month, -1), to: addDays(month, -1) },
    { key: 'year', label: 'This year', from: `${year}-01-01`, to: now },
    { key: 'last-year', label: 'Last year', from: `${year - 1}-01-01`, to: `${year - 1}-12-31` },
  ];
}

/** Reads the period from the URL. Defaults to this month; swaps reversed dates. */
export function reportPeriod(params: ReportParams): { from: string; to: string } {
  const now = today();
  const to = parseDay(params.to) ?? now;
  const from = parseDay(params.from) ?? `${to.slice(0, 7)}-01`;
  return from <= to ? { from, to } : { from: to, to: from };
}
