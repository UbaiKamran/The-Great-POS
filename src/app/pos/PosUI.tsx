// src/app/pos/PosUI.tsx
"use client";

import React, { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import Link from 'next/link';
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
        text: `Sale complete - Invoice #${result.invoice_no}, Total ${totalRupees}`,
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

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="border-b bg-background px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">{businessName}</h1>
            <p className="text-xs text-muted-foreground">Terminal Checkout &amp; Sales</p>
          </div>
          <div className="flex items-center gap-4">
            {userRole === 'admin' && (
              <Link href="/admin/users">
                <Button variant="outline" size="sm">Admin Console</Button>
              </Link>
            )}
            <span className="text-sm text-muted-foreground">
              User: <strong className="text-foreground">{userName}</strong>
              <Badge variant="secondary" className="ml-2 uppercase">{userRole}</Badge>
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 lg:p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Products</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <Input
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="flex-1"
                  />
                  <Input
                    placeholder="Scan barcode..."
                    value={barcode}
                    onChange={e => setBarcode(e.target.value)}
                    onKeyDown={handleBarcodeEnter}
                    className="w-44"
                  />
                </div>

                {categories.length > 0 && (
                  <Select value={categoryFilter} onValueChange={v => setCategoryFilter(v === '__all__' ? '' : (v ?? ''))}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="All categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">All categories</SelectItem>
                      {categories.map(cid => (
                        <SelectItem key={cid!} value={cid!}>{cid}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4">
                  {filteredProducts.map(p => {
                    const outOfStock = p.stock_qty === 0;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={outOfStock}
                        onClick={() => addToCart(p)}
                        className={[
                          'flex flex-col items-start rounded-lg border p-3 text-left transition-colors',
                          outOfStock
                            ? 'cursor-not-allowed border-border bg-muted/40 opacity-50'
                            : 'cursor-pointer border-border bg-card hover:border-primary hover:bg-primary/5 active:scale-[0.98]',
                        ].join(' ')}
                      >
                        <span className="line-clamp-2 text-sm font-medium leading-tight">{p.name}</span>
                        <span className="mt-1 text-sm font-semibold text-primary">
                          {formatMoney(p.price_paisa, currency)}
                        </span>
                        <span className={`mt-0.5 text-xs ${outOfStock ? 'text-destructive' : 'text-muted-foreground'}`}>
                          {outOfStock ? 'Out of stock' : `Stock: ${p.stock_qty}`}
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
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Cart</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {cart.length === 0 && (
                  <p className="py-4 text-center text-sm text-muted-foreground">Cart is empty</p>
                )}
                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {cart.map(item => (
                    <div key={item.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatMoney(item.price_paisa * item.qty, currency)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 w-6 p-0"
                          onClick={() =>
                            handleCartChange(c =>
                              c.map(i => i.id === item.id ? { ...i, qty: Math.max(i.qty - 1, 1) } : i)
                            )
                          }
                        >-</Button>
                        <span className="w-6 text-center text-sm">{item.qty}</span>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 w-6 p-0"
                          disabled={item.qty >= item.stock_qty}
                          onClick={() =>
                            handleCartChange(c =>
                              c.map(i => i.id === item.id ? { ...i, qty: Math.min(i.qty + 1, item.stock_qty) } : i)
                            )
                          }
                        >+</Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-6 px-2 text-xs"
                          onClick={() => handleCartChange(c => c.filter(i => i.id !== item.id))}
                        >X</Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <label className="shrink-0 text-sm">Discount (Rs):</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-24"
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
                  <p className="text-xs font-medium text-destructive">
                    Discount exceeds subtotal -- reduce it to proceed.
                  </p>
                )}
                {cashierDiscountWarning && !discountExceedsSubtotal && (
                  <p className="text-xs font-medium text-destructive">
                    Discount exceeds {CASHIER_MAX_DISCOUNT_PCT}% -- not allowed for cashiers.
                  </p>
                )}

                <div className="flex items-center gap-2">
                  <label className="shrink-0 text-sm">Payment:</label>
                  <Select
                    value={paymentMethod}
                    onValueChange={v => {
                      setPaymentMethod(v ?? 'cash');
                      resetIdempotency();
                    }}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="card">Card</SelectItem>
                      <SelectItem value="online">Online</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {paymentMethod === 'cash' && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <label className="shrink-0 text-sm">Cash received (Rs):</label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        className="w-24"
                        value={cashTendered}
                        onChange={e => setCashTendered(e.target.value)}
                        placeholder="0.00"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 px-2 text-xs"
                        onClick={() => setCashTendered(totalRupeesValue.toString())}
                      >
                        Exact
                      </Button>
                      {next500 > totalRupeesValue && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 px-2 text-xs"
                          onClick={() => setCashTendered(next500.toString())}
                        >
                          {next500}
                        </Button>
                      )}
                      {next1000 > totalRupeesValue && next1000 !== next500 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 px-2 text-xs"
                          onClick={() => setCashTendered(next1000.toString())}
                        >
                          {next1000}
                        </Button>
                      )}
                    </div>
                    {cashTendered !== '' && (
                      <p className={`text-sm font-medium ${changePaisa < 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                        Change to return: {changeRupees}{changePaisa < 0 ? ' (shortfall)' : ''}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between border-t pt-3">
                  <span className="font-semibold">Total</span>
                  <span className="text-lg font-bold">{totalRupees}</span>
                </div>

                <Button
                  className="w-full"
                  onClick={handleCheckout}
                  disabled={checkoutDisabled}
                >
                  {isSubmitting ? 'Processing...' : 'Checkout'}
                </Button>

                {disabledReason && (
                  <p className="text-center text-xs text-muted-foreground">
                    {disabledReason}
                  </p>
                )}

                {statusMessage && (
                  <p className={`text-sm ${
                    statusMessage.kind === 'error'
                      ? 'text-destructive'
                      : statusMessage.kind === 'success'
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-muted-foreground'
                  }`}>
                    {statusMessage.text}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

        </div>
      </main>
    </div>
  );
}
