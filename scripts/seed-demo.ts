/**
 * Fills the database with two years of realistic sample trading for demos.
 * Usage: npx tsx --env-file=.env.local scripts/seed-demo.ts --yes
 * Refuses to run if there are already more than 50 sales, so it cannot mix
 * sample data into a shop that is really trading.
 */
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { DEMO_CATEGORIES, DEMO_CUSTOMERS, DEMO_EXPENSES, DEMO_SUPPLIERS } from './demo-data';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
if (!process.argv.includes('--yes')) {
  console.log(`This adds sample data to ${url}\nRun again with --yes to continue.`);
  process.exit(1);
}

const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
const DAYS = 730;
const DAY_MS = 86_400_000;

// Fixed seed, so every demo database looks the same.
let state = 20261225;
function rand() {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];

type Row = Record<string, unknown>;
async function insert(table: string, rows: Row[]) {
  const chunks: Row[][] = [];
  for (let i = 0; i < rows.length; i += 1000) chunks.push(rows.slice(i, i + 1000));
  for (let i = 0; i < chunks.length; i += 4) {
    const results = await Promise.all(chunks.slice(i, i + 4).map((c) => db.from(table).insert(c)));
    const failed = results.find((r) => r.error);
    if (failed?.error) throw new Error(`${table}: ${failed.error.message}`);
  }
  console.log(`  ${table}: ${rows.length}`);
}

async function staffIds() {
  const { data, error } = await db.from('profiles').select('id, role').eq('is_active', true);
  if (error) throw error;
  const admin = data.find((p) => p.role === 'admin');
  if (!admin) throw new Error('Run scripts/seed.ts first: no active admin account found.');
  const cashiers = data.filter((p) => p.role === 'cashier').map((p) => p.id as string);
  return { admin: admin.id as string, cashiers: cashiers.length ? cashiers : [admin.id as string] };
}

async function main() {
  const { count, error } = await db.from('sales').select('id', { count: 'exact', head: true });
  if (error) throw error;
  if ((count ?? 0) > 50) throw new Error(`Found ${count} sales already. Demo data is only for new databases.`);

  const staff = await staffIds();
  const now = Date.now();
  // Midnight in Karachi (UTC+5) today
  const today = Math.floor((now + 5 * 3_600_000) / DAY_MS) * DAY_MS - 5 * 3_600_000;
  const start = today - (DAYS - 1) * DAY_MS;

  const categories: Row[] = [];
  const products = DEMO_CATEGORIES.flatMap((c, ci) => {
    const category_id = randomUUID();
    categories.push({ id: category_id, name: c.name });
    return c.products.map(([name, cost, price, weight], pi) => ({
      id: randomUUID(), name, category_id, weight,
      sku: `${c.code}-${String(pi + 1).padStart(3, '0')}`,
      barcode: `8964${String(ci + 1).padStart(3, '0')}${String(pi + 1).padStart(5, '0')}`,
      cost_paisa: cost * 100, price_paisa: price * 100,
      reorder_level: Math.max(6, weight * 7),
      supplier: ci % DEMO_SUPPLIERS.length, stock: 0,
    }));
  });
  const weighted = products.flatMap((p) => Array<typeof p>(p.weight).fill(p));

  const suppliers = DEMO_SUPPLIERS.map((s) => ({ id: randomUUID(), ...s }));
  const customers = DEMO_CUSTOMERS.map((c) => ({ id: randomUUID(), ...c }));
  const sales: Row[] = [], items: Row[] = [], payments: Row[] = [], movements: Row[] = [];
  const purchases: Row[] = [], purchaseItems: Row[] = [], expenses: Row[] = [];
  const owed = new Map<string, number>(), due = new Map<string, number>();
  const customerPayments: Row[] = [], supplierPayments: Row[] = [];
  const iso = (ms: number) => new Date(ms).toISOString();

  function restock(at: number, opening: boolean) {
    suppliers.forEach((s, si) => {
      const lines = products
        .filter((p) => p.supplier === si && (opening || p.stock < p.weight * 8))
        .map((p) => ({ p, qty: Math.ceil((p.weight * (opening ? 20 : 12)) / 12) * 12 }));
      if (!lines.length) return;
      const id = randomUUID();
      const total = lines.reduce((sum, l) => sum + l.qty * l.p.cost_paisa, 0);
      const paid = rand() < 0.6 ? total : Math.round((total * int(3, 8)) / 1000) * 100;
      due.set(s.id, (due.get(s.id) ?? 0) + total - paid);
      purchases.push({
        id, supplier_id: s.id, bill_no: `B-${int(1000, 9999)}`, subtotal_paisa: total, total_paisa: total,
        paid_paisa: paid, payment_method: rand() < 0.5 ? 'cash' : 'online', created_by: staff.admin, created_at: iso(at),
      });
      for (const { p, qty } of lines) {
        p.stock += qty;
        purchaseItems.push({ purchase_id: id, product_id: p.id, product_name: p.name, qty, unit_cost_paisa: p.cost_paisa });
        movements.push({ product_id: p.id, change_qty: qty, reason: 'purchase', ref_purchase_id: id, created_by: staff.admin, created_at: iso(at) });
      }
    });
  }

  let invoice = 0;
  for (let d = 0; d < DAYS; d++) {
    const day = start + d * DAY_MS;
    const date = new Date(day + 5 * 3_600_000);
    if (d === 0) restock(day + 8 * 3_600_000, true);
    // No restock in the last week, so the demo has low-stock items to show
    else if (d % 7 === 0 && d < DAYS - 6) restock(day + 8 * 3_600_000, false);

    const weekend = [0, 5, 6].includes(date.getUTCDay()) ? 1.35 : 1;
    const season = [1, 0.94, 1.22, 1.16, 1.02, 1.08, 0.96, 1.03, 0.98, 1.04, 1.1, 1.2][date.getUTCMonth()];
    const growth = 0.75 + (0.5 * d) / DAYS;
    const orders = Math.round(11 * weekend * season * growth * (0.8 + rand() * 0.4));

    for (let o = 0; o < orders; o++) {
      // Busy at midday and in the evening
      const hour = rand() < 0.4 ? int(10, 14) : int(16, 21);
      const at = day + hour * 3_600_000 + int(0, 3599) * 1000;
      if (at > now) continue;
      const chosen = new Map<string, { p: (typeof products)[number]; qty: number }>();
      for (let n = int(1, 6); n > 0; n--) {
        const p = pick(weighted);
        const qty = p.price_paisa > 100_000 ? 1 : int(1, 3);
        if (p.stock >= qty && !chosen.has(p.id)) chosen.set(p.id, { p, qty });
      }
      if (!chosen.size) continue;

      const id = randomUUID();
      const subtotal = [...chosen.values()].reduce((sum, { p, qty }) => sum + p.price_paisa * qty, 0);
      const discount = rand() < 0.12 ? Math.floor((subtotal * 5) / 10000) * 100 : 0;
      const total = subtotal - discount;
      const customer = rand() < 0.3 ? pick(customers) : null;
      const credit = customer !== null && rand() < 0.18;
      const paid = credit ? 0 : total;
      const method = rand() < 0.68 ? 'cash' : rand() < 0.55 ? 'card' : 'online';
      const reversed = !credit && rand() < 0.008;
      const cashier = pick(staff.cashiers);

      sales.push({
        id, invoice_no: `INV-D${String(++invoice).padStart(5, '0')}`, cashier_id: cashier, customer_id: customer?.id ?? null,
        subtotal_paisa: subtotal, discount_paisa: discount, tax_paisa: 0, total_paisa: total, paid_paisa: paid,
        payment_method: credit ? 'cash' : method, status: reversed ? 'refunded' : 'completed',
        reversed_at: reversed ? iso(at + 600_000) : null, reversed_by: reversed ? staff.admin : null,
        reversal_reason: reversed ? 'Customer returned goods' : null, created_at: iso(at),
      });
      if (paid) payments.push({ sale_id: id, method, amount_paisa: paid, created_at: iso(at) });
      if (credit) owed.set(customer.id, (owed.get(customer.id) ?? 0) + total);
      for (const { p, qty } of chosen.values()) {
        items.push({ sale_id: id, product_id: p.id, product_name: p.name, unit_price_paisa: p.price_paisa, cost_paisa: p.cost_paisa, qty, created_at: iso(at) });
        movements.push({ product_id: p.id, change_qty: -qty, reason: 'sale', ref_sale_id: id, created_by: cashier, created_at: iso(at) });
        if (reversed) movements.push({ product_id: p.id, change_qty: qty, reason: 'sale refunded', ref_sale_id: id, created_by: staff.admin, created_at: iso(at + 600_000) });
        else p.stock -= qty;
      }
    }

    // Mid-month and month-end: settle most of what is owed, and pay the bills
    const settleAt = day + 12 * 3_600_000;
    if ([15, 28].includes(date.getUTCDate()) && settleAt < now) {
      const settle = (book: Map<string, number>, rows: Row[], column: string) => {
        for (const [id, balance] of book) {
          const amount = Math.floor((balance * int(5, 10)) / 1000) * 100;
          if (amount < 10_000) continue;
          rows.push({ [column]: id, amount_paisa: amount, method: pick(['cash', 'online']), created_by: staff.admin, created_at: iso(settleAt) });
          book.set(id, balance - amount);
        }
      };
      settle(owed, customerPayments, 'customer_id');
      settle(due, supplierPayments, 'supplier_id');
    }
    for (const e of DEMO_EXPENSES) {
      if (date.getUTCDate() === e.day) {
        expenses.push({ category: e.category, note: e.note, amount_paisa: int(e.min, e.max) * 100, spent_on: date.toISOString().slice(0, 10), created_by: staff.admin });
      }
    }
  }

  console.log(`Adding sample data to ${url}`);
  await insert('categories', categories);
  await insert('suppliers', suppliers);
  await insert('customers', customers);
  await insert('products', products.map((p) => ({
    id: p.id, name: p.name, sku: p.sku, barcode: p.barcode, category_id: p.category_id,
    cost_paisa: p.cost_paisa, price_paisa: p.price_paisa, stock_qty: p.stock, reorder_level: p.reorder_level,
  })));
  await insert('purchases', purchases);
  await insert('sales', sales);
  await Promise.all([
    insert('purchase_items', purchaseItems), insert('sale_items', items), insert('payments', payments),
    insert('customer_payments', customerPayments), insert('supplier_payments', supplierPayments), insert('expenses', expenses),
  ]);
  await insert('stock_movements', movements);
  console.log('Demo data ready.');
}

main().catch((e) => {
  console.error('Demo seed failed:', e instanceof Error ? e.message : e);
  process.exit(1);
});
