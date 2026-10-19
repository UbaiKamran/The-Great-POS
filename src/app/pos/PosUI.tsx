// src/app/pos/PosUI.tsx
"use client";

import React, { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  ScanBarcode,
  Minus,
  Plus,
  Trash2,
  ShoppingCart,
  CheckCircle2,
} from 'lucide-react';
import { rupeesToPaisa, formatMoney } from '@/lib/money';
import { checkoutSale } from '@/app/pos/actions';

interface Product {
  id: string;
  name: string;
  barcode: string | null;
  price_paisa: number;
  stock_qty: number;
  category_id: string | null;
  is_active: boolean;
}

interface CartItem extends Product {
  qty: number;
}

interface PosUIProps {
  userName: string;
  userRole: string;
  businessName: string;
  currency: string;
  taxRateBps: number;
  products: Product[];
}

const CASHIER_MAX_DISCOUNT_PCT = 10; // percent of subtotal

export default function PosUI({
  userName,
  userRole,
  businessName,
  currency,
  taxRateBps,
  products,
}: PosUIProps) {
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [barcode, setBarcode] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountRupees, setDiscountRupees] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<string>('cash');
  const [cashTendered, setCashTendered] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ text: string; kind: 'success' | 'error' | 'info' } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const idempotencyKeyRef = useRef<string | null>(null);

  const resetIdempotency = useCallback(() => {
    idempotencyKeyRef.current = null;
  }, []);

  const handleCartChange = (updater: (prev: CartItem[]) => CartItem[]) => {
    setCart(updater);
    resetIdempotency();
  };

  // Unique categories from product list
  const categories = Array.from(
    new Map(products.filter(p => p.category_id).map(p => [p.category_id, p.category_id])).values()
  );

  const filteredProducts = products
    .filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .filter(p => (categoryFilter ? p.category_id === categoryFilter : true));

  const addToCart = (product: Product, qty = 1) => {
    if (product.stock_qty === 0) return;
    handleCartChange(prev => {
      const existing = prev.find(i => i.id === product.id);
      if (existing) {
        const newQty = Math.min(existing.qty + qty, product.stock_qty);
        return prev.map(i => i.id === product.id ? { ...i, qty: newQty } : i);
      }
      return [...prev, { ...product, qty: Math.min(qty, product.stock_qty) }];
    });
  };

  const handleBarcodeEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const prod = products.find(p => p.barcode === barcode.trim());
      if (prod) {
        addToCart(prod);
        setStatusMessage(null);
      } else {
        setStatusMessage({ text: 'Barcode not found', kind: 'error' });
      }
      setBarcode('');
    }
  };

  // Totals
  const subtotalPaisa = cart.reduce((sum, i) => sum + i.price_paisa * i.qty, 0);
  const discountPaisa = rupeesToPaisa(discountRupees);
  const clampedTotalPaisa = Math.max(0, subtotalPaisa - discountPaisa);
  const totalRupees = formatMoney(clampedTotalPaisa, currency);

  const tendered = rupeesToPaisa(cashTendered || '0');
  const changePaisa = tendered - clampedTotalPaisa;
  const changeRupees = paymentMethod === 'cash' ? formatMoney(Math.max(0, changePaisa), currency) : '';

  // Validation warnings
  const discountExceedsSubtotal = discountPaisa > subtotalPaisa && subtotalPaisa > 0;
  const cashierDiscountWarning =
    userRole === 'cashier' &&
    subtotalPaisa > 0 &&
    discountPaisa > Math.round(subtotalPaisa * CASHIER_MAX_DISCOUNT_PCT / 100);
  const cashShortfall = paymentMethod === 'cash' && clampedTotalPaisa > 0 && tendered < clampedTotalPaisa;

  const checkoutDisabled =
    isSubmitting ||
    cart.length === 0 ||
    discountExceedsSubtotal ||
    cashierDiscountWarning ||
    cashShortfall;

  const totalRupeesValue = clampedTotalPaisa / 100;
  const next500 = totalRupeesValue > 0 ? Math.ceil(totalRupeesValue / 500) * 500 : 0;
  const next1000 = totalRupeesValue > 0 ? Math.ceil(totalRupeesValue / 1000) * 1000 : 0;

  const disabledReason = (() => {
    if (!checkoutDisabled) return null;
    if (cart.length === 0) return 'Cart is empty';
    if (discountExceedsSubtotal) return 'Discount is more than the subtotal';
    if (cashierDiscountWarning) return 'Cashier discount is above 10 percent of subtotal';
    if (cashShortfall) {
      return totalRupees.startsWith('PKR')
        ? `Enter cash received of at least ${totalRupees}`
        : `Enter cash received of at least PKR ${(clampedTotalPaisa / 100).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    if (isSubmitting) return 'Processing...';
    return null;
  })();

  const handleCheckout = async () => {
    setIsSubmitting(true);
    setStatusMessage(null);
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }
    const payload = {
      items: cart.map(i => ({ product_id: i.id, qty: i.qty })),
      payment_method: paymentMethod,
      discount_paisa: discountPaisa,
      idempotency_key: idempotencyKeyRef.current,
    };
    const result = await checkoutSale(payload);
    if (result.error) {
      setStatusMessage({ text: result.error, kind: 'error' });
      idempotencyKeyRef.current = null;
    } else if (result.success) {
      setStatusMessage({
        text: `Sale complete — Invoice #${result.invoice_no}, Total ${totalRupees}`,
        kind: 'success',
      });
      setCart([]);
      setDiscountRupees('0');
      setCashTendered('');
      setBarcode('');
      idempotencyKeyRef.current = null;
      router.refresh();
    }
    setIsSubmitting(false);
  };

  // Stock label helpers
  const stockLabel = (qty: number) => {
    if (qty === 0) return { text: 'Out of stock', color: 'text-[#DC2626]' };
    if (qty <= 5) return { text: `Low — ${qty} left`, color: 'text-[#B45309]' };
    return { text: `${qty} in stock`, color: 'text-[#15803D]' };
  };

  const rubikFont = { fontFamily: 'var(--font-rubik, system-ui, sans-serif)' } as React.CSSProperties;

  return (
    <main className="mx-auto max-w-7xl p-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">

        {/* ── Left: Products ── */}
        <div className="flex-1 min-w-0 space-y-4">

          {/* Search + Barcode row */}
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
                aria-hidden="true"
              />
              <Input
                placeholder="Search products…"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="h-11 pl-9 rounded-lg border-border focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="relative w-44">
              <ScanBarcode
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
                aria-hidden="true"
              />
              <Input
                placeholder="Scan barcode…"
                value={barcode}
                onChange={e => setBarcode(e.target.value)}
                onKeyDown={handleBarcodeEnter}
                className="h-11 pl-9 rounded-lg border-border focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          {/* Category pills */}
          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCategoryFilter('')}
                className={[
                  'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors duration-150',
                  categoryFilter === ''
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-card text-foreground hover:border-primary hover:text-primary',
                ].join(' ')}
              >
                All
              </button>
              {categories.map(cid => (
                <button
                  key={cid!}
                  type="button"
                  onClick={() => setCategoryFilter(cid!)}
                  className={[
                    'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors duration-150',
                    categoryFilter === cid
                      ? 'border-primary bg-primary text-white'
                      : 'border-border bg-card text-foreground hover:border-primary hover:text-primary',
                  ].join(' ')}
                >
                  {cid}
                </button>
              ))}
            </div>
          )}

          {/* Product grid */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map(p => {
              const outOfStock = p.stock_qty === 0;
              const stock = stockLabel(p.stock_qty);
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={outOfStock}
                  onClick={() => addToCart(p)}
                  aria-label={`Add ${p.name} to cart`}
                  className={[
                    'flex flex-col items-start rounded-xl border p-3 text-left transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary',
                    outOfStock
                      ? 'cursor-not-allowed border-border bg-muted/40 opacity-50'
                      : 'cursor-pointer border-border bg-card hover:border-primary active:scale-[0.98]',
                  ].join(' ')}
                >
                  <span className="line-clamp-2 text-sm font-medium leading-snug text-foreground">
                    {p.name}
                  </span>
                  <span
                    className="mt-1 text-sm font-semibold tabular-nums text-primary"
                    style={rubikFont}
                  >
                    {formatMoney(p.price_paisa, currency)}
                  </span>
                  <span className={`mt-0.5 text-xs ${stock.color}`}>
                    {stock.text}
                  </span>
                </button>
              );
            })}
            {filteredProducts.length === 0 && (
              <p className="col-span-full py-8 text-center text-sm text-muted-foreground">
                No products match your search.
              </p>
            )}
          </div>
        </div>

        {/* ── Right: Cart ── */}
        <div className="w-full lg:w-[400px] lg:shrink-0 lg:sticky lg:top-6">
          <div className="rounded-xl border border-border bg-card">
            {/* Cart header */}
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-foreground" style={rubikFont}>
                Cart
                {cart.length > 0 && (
                  <Badge variant="secondary" className="ml-2 tabular-nums">
                    {cart.length}
                  </Badge>
                )}
              </h2>
            </div>

            <div className="space-y-4 p-5">
              {/* Empty state */}
              {cart.length === 0 && (
                <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
                  <ShoppingCart className="h-10 w-10 opacity-30" aria-hidden="true" />
                  <p className="text-sm">Cart is empty</p>
                </div>
              )}

              {/* Cart items */}
              {cart.length > 0 && (
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {cart.map(item => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
                        <p className="text-xs tabular-nums text-muted-foreground" style={rubikFont}>
                          {formatMoney(item.price_paisa, currency)} × {item.qty}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {/* Minus */}
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          className="flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-border bg-card text-foreground hover:border-primary hover:text-primary transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary"
                          onClick={() =>
                            handleCartChange(c =>
                              c.map(i => i.id === item.id ? { ...i, qty: Math.max(i.qty - 1, 1) } : i)
                            )
                          }
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        {/* Qty */}
                        <span
                          className="w-7 text-center text-sm font-semibold tabular-nums text-foreground"
                          style={rubikFont}
                        >
                          {item.qty}
                        </span>
                        {/* Plus */}
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={item.qty >= item.stock_qty}
                          className="flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-border bg-card text-foreground hover:border-primary hover:text-primary transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
                          onClick={() =>
                            handleCartChange(c =>
                              c.map(i => i.id === item.id ? { ...i, qty: Math.min(i.qty + 1, item.stock_qty) } : i)
                            )
                          }
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        {/* Remove */}
                        <button
                          type="button"
                          aria-label={`Remove ${item.name} from cart`}
                          className="flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-border bg-card text-[#DC2626] hover:border-[#DC2626] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                          onClick={() => handleCartChange(c => c.filter(i => i.id !== item.id))}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Subtotal */}
              {cart.length > 0 && (
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="tabular-nums" style={rubikFont}>
                    {formatMoney(subtotalPaisa, currency)}
                  </span>
                </div>
              )}

              {/* Discount */}
              <div className="flex items-center gap-2">
                <label htmlFor="discount-input" className="shrink-0 text-sm text-muted-foreground">
                  Discount (Rs)
                </label>
                <Input
                  id="discount-input"
                  type="number"
                  min="0"
                  step="0.01"
                  className="h-11 w-28 rounded-lg tabular-nums focus:ring-2 focus:ring-primary"
                  value={discountRupees}
                  onChange={e => {
                    const raw = e.target.value;
                    const num = Math.max(0, parseFloat(raw) || 0);
                    const rounded = Math.round(num * 100) / 100;
                    setDiscountRupees(rounded.toString());
                    resetIdempotency();
                  }}
                />
              </div>

              {discountExceedsSubtotal && (
                <p className="text-xs font-medium text-[#DC2626]">
                  Discount exceeds subtotal — reduce it to proceed.
                </p>
              )}
              {cashierDiscountWarning && !discountExceedsSubtotal && (
                <p className="text-xs font-medium text-[#DC2626]">
                  Discount exceeds {CASHIER_MAX_DISCOUNT_PCT}% — not allowed for cashiers.
                </p>
              )}

              {/* Payment method — segmented buttons */}
              <div className="space-y-1.5">
                <p className="text-sm text-muted-foreground">Payment method</p>
                <div className="flex rounded-lg border border-border overflow-hidden">
                  {(['cash', 'card', 'online'] as const).map((method, idx) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => { setPaymentMethod(method); resetIdempotency(); }}
                      className={[
                        'flex-1 py-2.5 text-sm font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary',
                        idx !== 0 ? 'border-l border-border' : '',
                        paymentMethod === method
                          ? 'bg-primary text-white'
                          : 'bg-card text-foreground hover:bg-muted',
                      ].join(' ')}
                    >
                      {method.charAt(0).toUpperCase() + method.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cash received (cash only) */}
              {paymentMethod === 'cash' && (
                <div className="space-y-2">
                  <label htmlFor="cash-received" className="text-sm text-muted-foreground">
                    Cash received (Rs)
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      id="cash-received"
                      type="number"
                      min="0"
                      step="0.01"
                      className="h-11 w-28 rounded-lg tabular-nums focus:ring-2 focus:ring-primary"
                      value={cashTendered}
                      onChange={e => setCashTendered(e.target.value)}
                      placeholder="0.00"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-11 rounded-lg"
                      onClick={() => setCashTendered(totalRupeesValue.toString())}
                    >
                      Exact
                    </Button>
                    {next500 > totalRupeesValue && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-11 rounded-lg tabular-nums"
                        onClick={() => setCashTendered(next500.toString())}
                      >
                        {next500}
                      </Button>
                    )}
                    {next1000 > totalRupeesValue && next1000 !== next500 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-11 rounded-lg tabular-nums"
                        onClick={() => setCashTendered(next1000.toString())}
                      >
                        {next1000}
                      </Button>
                    )}
                  </div>
                  {cashTendered !== '' && (
                    <p
                      className={`text-sm font-medium tabular-nums ${changePaisa < 0 ? 'text-[#DC2626]' : 'text-[#15803D]'}`}
                      style={rubikFont}
                    >
                      Change to return: {changeRupees}{changePaisa < 0 ? ' (shortfall)' : ''}
                    </p>
                  )}
                </div>
              )}

              {/* Total */}
              <div className="flex items-center justify-between border-t border-border pt-4">
                <span className="text-base font-semibold text-foreground">Total</span>
                <span
                  className="text-3xl font-bold tabular-nums text-foreground"
                  style={rubikFont}
                >
                  {totalRupees}
                </span>
              </div>

              {/* Checkout button */}
              <Button
                className="h-14 w-full rounded-xl text-lg font-semibold bg-primary text-white hover:bg-primary/90 focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 transition-colors duration-150"
                onClick={handleCheckout}
                disabled={checkoutDisabled}
              >
                {isSubmitting ? 'Processing…' : 'Checkout'}
              </Button>

              {/* Disabled reason */}
              {disabledReason && (
                <p className="text-center text-xs text-muted-foreground">
                  {disabledReason}
                </p>
              )}

              {/* Status messages */}
              {statusMessage && statusMessage.kind === 'success' && (
                <div className="flex items-start gap-2 rounded-lg border border-[#15803D] bg-[#F0FDF4] p-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                  <p className="text-sm text-[#15803D]">{statusMessage.text}</p>
                </div>
              )}
              {statusMessage && statusMessage.kind === 'error' && (
                <p className="text-sm text-[#DC2626]">{statusMessage.text}</p>
              )}
              {statusMessage && statusMessage.kind === 'info' && (
                <p className="text-sm text-muted-foreground">{statusMessage.text}</p>
              )}
            </div>
          </div>
        </div>

      </div>
    </main>
  );
}
