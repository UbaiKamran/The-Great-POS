import type { SupabaseClient } from '@supabase/supabase-js';

export interface ReceiptData {
  id: string;
  invoice_no: string;
  created_at: string;
  status: 'completed' | 'voided' | 'refunded';
  payment_method: string;
  subtotal_paisa: number;
  discount_paisa: number;
  tax_paisa: number;
  total_paisa: number;
  paid_paisa: number;
  tendered_paisa: number | null;
  reversal_reason: string | null;
  reversed_at: string | null;
  cashier_name: string;
  customer: { id: string; name: string; phone: string | null } | null;
  items: { id: string; product_name: string; qty: number; unit_price_paisa: number }[];
  shop: { business_name: string; address: string | null; phone: string | null; currency: string; receipt_footer: string | null };
}

/** Loads one sale for display. RLS limits cashiers to their own sales. */
export async function loadReceipt(supabase: SupabaseClient, id: string): Promise<ReceiptData | null> {
  const [{ data: sale }, { data: shop }] = await Promise.all([
    supabase.from('sales').select(
      `id, invoice_no, created_at, status, payment_method, subtotal_paisa, discount_paisa, tax_paisa, total_paisa,
       paid_paisa, tendered_paisa, reversal_reason, reversed_at,
       cashier:profiles!sales_cashier_id_fkey(full_name), customer:customers(id, name, phone),
       items:sale_items(id, product_name, qty, unit_price_paisa)`
    ).eq('id', id).maybeSingle(),
    supabase.from('settings').select('business_name, address, phone, currency, receipt_footer').eq('id', 1).maybeSingle(),
  ]);
  if (!sale) return null;
  const { cashier, ...rest } = sale as unknown as Omit<ReceiptData, 'cashier_name' | 'shop'> & { cashier: { full_name: string } | null };
  return {
    ...rest,
    cashier_name: cashier?.full_name ?? 'Staff',
    shop: shop ?? { business_name: 'POS', address: null, phone: null, currency: 'PKR', receipt_footer: null },
  };
}
