import { parseDay } from '@/lib/dates';
import type { SalesFilter } from '@/lib/reports';

export type SalesParams = Partial<Record<'from' | 'to' | 'status' | 'method' | 'cashier' | 'search' | 'page', string>>;

const STATUSES = ['completed', 'voided', 'refunded'];
const METHODS = ['cash', 'card', 'online', 'credit'];
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Drops anything in the query string that is not a valid filter. */
export function parseSalesFilter(p: SalesParams): SalesFilter {
  return {
    from: parseDay(p.from),
    to: parseDay(p.to),
    status: STATUSES.includes(p.status ?? '') ? p.status : undefined,
    method: METHODS.includes(p.method ?? '') ? p.method : undefined,
    cashier: UUID.test(p.cashier ?? '') ? p.cashier : undefined,
    search: p.search?.trim().slice(0, 100) || undefined,
  };
}
