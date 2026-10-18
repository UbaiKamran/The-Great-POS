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

export function formatMoney(paisa: number | bigint, currency: string = 'PKR'): string {
  const p = Number(paisa);
  return `${currency} ${(p / 100).toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
