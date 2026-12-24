'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ReceiptData } from '@/lib/receipt';
import { BillPanel } from './bill-panel';
import { ProductGrid } from './product-grid';
import { SaleComplete } from './sale-complete';
import type { CartLine, PosCustomer, PosProduct } from './types';

interface RegisterProps {
  products: PosProduct[];
  customers: PosCustomer[];
  currency: string;
  taxRateBps: number;
  isAdmin: boolean;
}

export function Register({ products, customers, currency, taxRateBps, isAdmin }: RegisterProps) {
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [billNumber, setBillNumber] = useState(0);

  function setQty(product: PosProduct, qty: number) {
    const allowed = Math.min(qty, product.stock_qty, 1000);
    setLines((prev) => {
      if (allowed <= 0) return prev.filter((l) => l.product.id !== product.id);
      if (!prev.some((l) => l.product.id === product.id)) return [...prev, { product, qty: allowed }];
      return prev.map((l) => (l.product.id === product.id ? { ...l, qty: allowed } : l));
    });
  }

  const add = (product: PosProduct) =>
    setLines((prev) => {
      if (product.stock_qty <= 0) return prev;
      const line = prev.find((l) => l.product.id === product.id);
      if (!line) return [...prev, { product, qty: 1 }];
      const qty = Math.min(line.qty + 1, product.stock_qty, 1000);
      return prev.map((l) => (l === line ? { ...l, qty } : l));
    });

  function startNewBill() {
    setLines([]);
    setBillNumber((n) => n + 1); // remounts the bill, clearing payment details
    router.refresh(); // picks up the new stock levels
  }

  function handleSold(sold: ReceiptData | null) {
    setReceipt(sold);
    startNewBill();
  }

  return (
    <main className="grid flex-1 lg:flex-none lg:h-[calc(100dvh-3.5rem)] lg:grid-cols-[minmax(0,1fr)_25rem] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
      <ProductGrid products={products} lines={lines} currency={currency} onAdd={add} searchRef={searchRef} />
      <BillPanel key={billNumber} lines={lines} customers={customers} currency={currency} taxRateBps={taxRateBps}
        isAdmin={isAdmin} onQty={setQty} onClear={startNewBill} onSold={handleSold} />
      <SaleComplete receipt={receipt} onClose={() => { setReceipt(null); searchRef.current?.focus(); }} />
    </main>
  );
}
