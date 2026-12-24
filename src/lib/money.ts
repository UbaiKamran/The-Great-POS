export function rupeesToPaisa(rupees: number | string): number {
  if (typeof rupees === 'number') {
    return Math.round(rupees * 100);
  }
  const clean = rupees.trim();
  if (!clean) return 0;
  const num = Number(clean);
  if (isNaN(num)) return 0;
  return Math.round(num * 100);
}

export function paisaToRupees(paisa: number | bigint): string {
  const p = Number(paisa);
  return (p / 100).toFixed(2);
}

/** "PKR 1,250" for whole rupees, "PKR 1,250.50" otherwise. */
export function formatMoney(paisa: number | bigint, currency: string = 'PKR'): string {
  const p = Number(paisa);
  const digits = p % 100 === 0 ? 0 : 2;
  const amount = Math.abs(p / 100).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return `${p < 0 ? '−' : ''}${currency} ${amount}`;
}

/** Short form for chart axes: 950, 12K, 1.4M. */
export function formatCompact(paisa: number): string {
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(paisa / 100);
}

/** Tax on one line. Matches create_sale(), which rounds each line half up. */
export function lineTaxPaisa(pricePaisa: number, qty: number, taxRateBps: number): number {
  return Math.round((pricePaisa * qty * taxRateBps) / 10000);
}
