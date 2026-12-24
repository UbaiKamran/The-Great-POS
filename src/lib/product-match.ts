export interface Searchable {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
}

/** Every typed word must appear in the name, SKU or barcode. */
export function matchesProduct(p: Searchable, text: string): boolean {
  const haystack = `${p.name} ${p.sku ?? ''} ${p.barcode ?? ''}`.toLowerCase();
  return text.toLowerCase().split(/\s+/).every((word) => haystack.includes(word));
}

/** An exact barcode or SKU, as sent by a scanner. */
export function findExact<T extends Searchable>(products: T[], text: string): T | undefined {
  const code = text.trim().toLowerCase();
  if (!code) return undefined;
  return products.find((p) => p.barcode?.toLowerCase() === code || p.sku?.toLowerCase() === code);
}
