import { lineTaxPaisa } from './money';

export interface PricedLine {
  product: { price_paisa: number };
  qty: number;
}

export interface CartTotals {
  subtotal: number;
  tax: number;
  total: number;
  maxDiscount: number;
}

/** Shown to the cashier only. create_sale() works out the real totals again. */
export function cartTotals(lines: PricedLine[], discountPaisa: number, taxRateBps: number, isAdmin: boolean): CartTotals {
  const subtotal = lines.reduce((sum, l) => sum + l.product.price_paisa * l.qty, 0);
  const tax = lines.reduce((sum, l) => sum + lineTaxPaisa(l.product.price_paisa, l.qty, taxRateBps), 0);
  return {
    subtotal,
    tax,
    total: Math.max(0, subtotal - discountPaisa) + tax,
    maxDiscount: isAdmin ? subtotal : Math.floor(subtotal / 10),
  };
}

/** Round amounts a customer is likely to hand over for this bill, in rupees. */
export function quickCash(totalPaisa: number): number[] {
  const rupees = totalPaisa / 100;
  if (rupees <= 0) return [];
  const notes = [100, 500, 1000, 5000].map((note) => Math.ceil(rupees / note) * note);
  return [...new Set(notes)].filter((n) => n > rupees).slice(0, 3);
}
