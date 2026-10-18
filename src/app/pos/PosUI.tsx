// src/app/pos/PosUI.tsx
"use client";

import React, { useState, useEffect, useRef } from 'react';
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

export default function PosUI({
  userName,
  userRole,
  businessName,
  currency,
  taxRateBps,
  products,
}: PosUIProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [barcode, setBarcode] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountRupees, setDiscountRupees] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<string>('cash');
  const [cashTendered, setCashTendered] = useState('0');
  const [statusMessage, setStatusMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const idempotencyKeyRef = useRef<string | null>(null);

  // Reset idempotency when cart or related inputs change
  useEffect(() => {
    idempotencyKeyRef.current = null;
  }, [cart, discountRupees, paymentMethod]);

  const filteredProducts = products
    .filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .filter(p => (categoryFilter ? p.category_id === categoryFilter : true));

  const addToCart = (product: Product, qty = 1) => {
    setCart(prev => {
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
      const prod = products.find(p => p.barcode === barcode);
      if (prod) addToCart(prod);
      else setStatusMessage('Product not found');
      setBarcode('');
    }
  };

  const totalPaisa = cart.reduce((sum, i) => sum + i.price_paisa * i.qty, 0) - rupeesToPaisa(discountRupees);
  const totalRupees = formatMoney(totalPaisa, currency);
  const changeRupees = paymentMethod === 'cash' ? formatMoney(rupeesToPaisa(cashTendered) - totalPaisa, currency) : '';

  const handleCheckout = async () => {
    setIsSubmitting(true);
    setStatusMessage('');
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }
    const payload = {
      items: cart.map(i => ({ product_id: i.id, qty: i.qty })),
      payment_method: paymentMethod,
      discount_paisa: rupeesToPaisa(discountRupees),
      idempotency_key: idempotencyKeyRef.current,
    };
    const result = await checkoutSale(payload);
    if (result.error) {
      setStatusMessage(result.error);
    } else if (result.success) {
      setStatusMessage(`Sale successful – Invoice #${result.invoice_no}, Total ${totalRupees}`);
      setCart([]);
    }
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="border-b bg-background px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">{businessName}</h1>
            <p className="text-xs text-muted-foreground">Terminal Checkout & Sales</p>
          </div>
          <div className="flex items-center gap-4">
            {userRole === 'admin' && (
              <Link href="/admin/users"><Button variant="outline" size="sm">Admin Console</Button></Link>
            )}
            <span className="text-sm text-muted-foreground">
              User: <strong className="text-foreground">{userName}</strong>
              <Badge variant="secondary" className="ml-2 uppercase">{userRole}</Badge>
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-6 space-y-6">
        <Card>
          <CardHeader><CardTitle>Search / Add Products</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Input placeholder="Search products..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            <Select value={categoryFilter} onValueChange={(value) => setCategoryFilter(value ?? '')}>
              <SelectTrigger><SelectValue placeholder="All categories" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">All categories</SelectItem>
                {/* Category options can be populated dynamically */}
              </SelectContent>
            </Select>
            <div className="grid grid-cols-4 gap-2">
              {filteredProducts.map(p => (
                <Button key={p.id} variant="outline" disabled={p.stock_qty === 0} onClick={() => addToCart(p)} className="flex flex-col items-start p-2">
                  <span className="font-medium">{p.name}</span>
                  <span className="text-xs">{formatMoney(p.price_paisa, currency)}</span>
                  <span className="text-xs text-muted-foreground">Stock: {p.stock_qty}</span>
                </Button>
              ))}
            </div>
            <Input placeholder="Barcode" value={barcode} onChange={e => setBarcode(e.target.value)} onKeyDown={handleBarcodeEnter} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Cart</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {cart.length === 0 && <p className="text-muted-foreground">Cart is empty</p>}
            {cart.map(item => (
              <div key={item.id} className="flex items-center justify-between">
                <span>{item.name}</span>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setCart(c => c.map(i => i.id === item.id ? { ...i, qty: Math.max(i.qty - 1, 1) } : i))}>-</Button>
                  <span>{item.qty}</span>
                  <Button size="sm" variant="outline" onClick={() => setCart(c => c.map(i => i.id === item.id ? { ...i, qty: Math.min(i.qty + 1, item.stock_qty) } : i))}>+</Button>
                  <Button size="sm" variant="destructive" onClick={() => setCart(c => c.filter(i => i.id !== item.id))}>Remove</Button>
                </div>
              </div>
            ))}
            <div className="flex items-center space-x-2 mt-4">
              <span>Discount (₹):</span>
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
                }}
              />
            </div>
            <div className="flex items-center space-x-2 mt-2">
              <span>Payment Method:</span>
              <Select value={paymentMethod} onValueChange={(value) => setPaymentMethod(value ?? '')}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {paymentMethod === 'cash' && (
              <div className="flex items-center space-x-2 mt-2">
                <span>Tendered (₹):</span>
                <Input className="w-24" value={cashTendered} onChange={e => setCashTendered(e.target.value)} />
                <span>Change: {changeRupees}</span>
              </div>
            )}
            <div className="mt-4 font-bold">Total: {totalRupees}</div>
            <Button onClick={handleCheckout} disabled={isSubmitting || cart.length === 0}>Checkout</Button>
            {statusMessage && <p className="text-sm text-muted-foreground mt-2">{statusMessage}</p>}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
