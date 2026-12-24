'use client';

import { useEffect, useMemo, useState } from 'react';
import { ScanBarcode } from 'lucide-react';
import { cn } from 'cn';
import { Input } from '@/components/ui/input';
import { formatMoney } from '@/lib/money';
import { findExact, matchesProduct } from '@/lib/product-match';
import type { CartLine, PosProduct } from './types';

interface ProductGridProps {
  products: PosProduct[];
  lines: CartLine[];
  currency: string;
  onAdd: (product: PosProduct) => void;
  searchRef: React.RefObject<HTMLInputElement | null>;
}

const MAX_SHOWN = 120;

export function ProductGrid({ products, lines, currency, onAdd, searchRef }: ProductGridProps) {
  const [text, setText] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key !== 'F2') return;
      e.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [searchRef]);

  const categories = useMemo(() => {
    const names = new Map<string, string>();
    for (const p of products) if (p.category_id && p.category_name) names.set(p.category_id, p.category_name);
    return [...names].sort((a, b) => a[1].localeCompare(b[1]));
  }, [products]);

  const matches = products.filter((p) => (!category || p.category_id === category) && (!text.trim() || matchesProduct(p, text.trim())));
  const inCart = new Map(lines.map((l) => [l.product.id, l.qty]));

  /** Scanners type the barcode and press Enter. */
  function handleEnter() {
    if (!text.trim()) return;
    const product = findExact(products, text) ?? (matches.length === 1 ? matches[0] : undefined);
    if (!product) return setNotice(matches.length ? 'Several products match. Tap the right one.' : `Nothing found for “${text}”.`);
    if (product.stock_qty <= (inCart.get(product.id) ?? 0)) setNotice(`No more ${product.name} in stock.`);
    else { onAdd(product); setNotice(''); }
    setText('');
  }

  const chip = (active: boolean) => cn(
    'h-11 shrink-0 rounded-lg border px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    active ? 'border-primary bg-primary font-medium text-primary-foreground' : 'border-input bg-card hover:border-primary'
  );

  return (
    <section aria-label="Products" className="flex min-w-0 flex-col lg:min-h-0">
      <div className="space-y-3 px-4 pt-4 pb-3">
        <div className="relative">
          <ScanBarcode className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input ref={searchRef} autoFocus value={text} aria-label="Search products or scan a barcode" placeholder="Search or scan a barcode (F2)"
            autoComplete="off" className="h-12 pl-11 text-base md:text-base" onChange={(e) => { setText(e.target.value); setNotice(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter') handleEnter(); if (e.key === 'Escape') setText(''); }} />
        </div>
        <p role="status" className={notice ? 'text-sm text-destructive' : 'sr-only'}>{notice}</p>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Categories">
          <button type="button" aria-pressed={!category} onClick={() => setCategory(null)} className={chip(!category)}>All</button>
          {categories.map(([id, name]) => (
            <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)} className={chip(category === id)}>{name}</button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-4 lg:min-h-0">
        {matches.length === 0 && <p className="py-16 text-center text-sm text-muted-foreground">No products match.</p>}
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {matches.slice(0, MAX_SHOWN).map((p) => {
            const qty = inCart.get(p.id) ?? 0;
            const left = p.stock_qty - qty;
            return (
              <li key={p.id}>
                <button type="button" disabled={left <= 0} onClick={() => { onAdd(p); setNotice(''); }}
                  className={cn('relative flex h-full min-h-28 w-full flex-col justify-between gap-2 rounded-xl border bg-card p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                    left > 0 ? 'hover:border-primary active:bg-muted' : 'cursor-not-allowed bg-muted/50 text-muted-foreground', qty > 0 && 'border-primary')}>
                  <span className={cn('line-clamp-2 text-sm leading-snug', qty > 0 && 'pr-7')}>{p.name}</span>
                  <span>
                    <span className="block font-semibold tabular-nums">{formatMoney(p.price_paisa, currency)}</span>
                    <span className={cn('text-xs', left > 0 && left <= p.reorder_level ? 'text-warning' : 'text-muted-foreground')}>
                      {left > 0 ? `${left} left` : p.stock_qty > 0 ? 'All in this bill' : 'Out of stock'}
                    </span>
                  </span>
                  {qty > 0 && <span className="absolute top-2.5 right-2.5 grid h-6 min-w-6 place-items-center rounded-md bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums">{qty}<span className="sr-only"> in bill</span></span>}
                </button>
              </li>
            );
          })}
        </ul>
        {matches.length > MAX_SHOWN && <p className="py-4 text-center text-sm text-muted-foreground">Showing {MAX_SHOWN} of {matches.length}. Search to narrow this down.</p>}
      </div>
    </section>
  );
}
