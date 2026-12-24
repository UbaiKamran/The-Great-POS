import { createClient } from '@/lib/supabase/server';
import { bucketLabel, type Bucket } from './ranges';

export interface Summary {
  orders: number;
  items: number;
  gross_paisa: number;
  discount_paisa: number;
  tax_paisa: number;
  sales_paisa: number;
  credit_paisa: number;
  cogs_paisa: number;
  expenses_paisa: number;
  purchases_paisa: number;
  returns: number;
  returns_paisa: number;
}

export interface SeriesPoint {
  label: string;
  orders: number;
  sales_paisa: number;
  profit_paisa: number;
  purchases_paisa: number;
}

export interface BreakdownRow {
  name: string;
  qty: number;
  sales_paisa: number;
  profit_paisa?: number;
}

export type Breakdown = Record<'products' | 'categories' | 'cashiers' | 'payments', BreakdownRow[]>;

export interface ShopPosition {
  stock_cost_paisa: number;
  low_count: number;
  product_count: number;
  receivable_paisa: number;
  payable_paisa: number;
  low_stock: { id: string; name: string; stock_qty: number; reorder_level: number }[];
}

export interface SaleRow {
  id: string;
  invoice_no: string;
  created_at: string;
  status: 'completed' | 'voided' | 'refunded';
  payment_method: 'cash' | 'card' | 'online';
  subtotal_paisa: number;
  discount_paisa: number;
  tax_paisa: number;
  total_paisa: number;
  paid_paisa: number;
  customer_name: string | null;
  cashier_name: string;
}

export interface SalesList {
  count: number;
  completed_count: number;
  total_paisa: number;
  credit_paisa: number;
  rows: SaleRow[];
}

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(`${name}: ${error.message}`);
  return data as T;
}

const period = (from: string, to: string) => ({ p_from: from, p_to: to });

export const getSummary = (from: string, to: string) => rpc<Summary>('report_summary', period(from, to));
export const getBreakdown = (from: string, to: string) => rpc<Breakdown>('report_breakdown', period(from, to));
export const getShopPosition = () => rpc<ShopPosition>('shop_position');

export async function getSeries(from: string, to: string, bucket: Bucket): Promise<SeriesPoint[]> {
  const rows = await rpc<(Omit<SeriesPoint, 'label'> & { bucket: string })[]>('report_series', { ...period(from, to), p_bucket: bucket });
  return rows.map(({ bucket: at, ...row }) => ({ ...row, label: bucketLabel(at, bucket) }));
}

export interface SalesFilter {
  from?: string;
  to?: string;
  status?: string;
  method?: string;
  cashier?: string;
  search?: string;
}

export const listSales = (f: SalesFilter, limit: number, offset = 0) =>
  rpc<SalesList>('list_sales', {
    p_from: f.from ?? null, p_to: f.to ?? null, p_status: f.status ?? null, p_method: f.method ?? null,
    p_cashier: f.cashier ?? null, p_search: f.search ?? null, p_limit: limit, p_offset: offset,
  });

/** Sales less discounts, tax and the cost of the goods. */
export const grossProfit = (s: Summary) => s.gross_paisa - s.discount_paisa - s.cogs_paisa;
