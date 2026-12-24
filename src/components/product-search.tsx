'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { cn } from 'cn';
import { Input } from '@/components/ui/input';
import { findExact, matchesProduct, type Searchable } from '@/lib/product-match';

interface ProductSearchProps<T extends Searchable> {
  products: T[];
  onPick: (product: T) => void;
  placeholder: string;
}

/** Type to search, or scan a barcode (scanners type the code and press Enter). */
export function ProductSearch<T extends Searchable>({ products, onPick, placeholder }: ProductSearchProps<T>) {
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const matches = text.trim() ? products.filter((p) => matchesProduct(p, text)).slice(0, 8) : [];

  function pick(product: T) {
    onPick(product);
    setText('');
    setActive(0);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault(); // never submit the surrounding form
      const product = findExact(products, text) ?? matches[active];
      if (product) pick(product);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => Math.max(0, Math.min(matches.length - 1, i + step)));
    } else if (e.key === 'Escape') setText('');
  }

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input value={text} placeholder={placeholder} aria-label={placeholder} role="combobox" aria-expanded={matches.length > 0}
        aria-controls="product-matches" aria-activedescendant={matches[active] ? `match-${matches[active].id}` : undefined}
        autoComplete="off" className="h-11 pl-9" onKeyDown={handleKeyDown}
        onChange={(e) => { setText(e.target.value); setActive(0); }} />
      {text.trim() && (
        <ul id="product-matches" role="listbox" className="mt-2 divide-y rounded-lg border">
          {matches.length === 0 && <li className="px-3 py-2.5 text-sm text-muted-foreground">No product matches “{text}”.</li>}
          {matches.map((p, i) => (
            <li key={p.id} id={`match-${p.id}`} role="option" aria-selected={i === active} onClick={() => pick(p)} onMouseEnter={() => setActive(i)}
              className={cn('flex cursor-pointer justify-between gap-3 px-3 py-2.5 text-sm', i === active && 'bg-muted')}>
              <span>{p.name}</span>
              <span className="text-muted-foreground">{p.sku}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
