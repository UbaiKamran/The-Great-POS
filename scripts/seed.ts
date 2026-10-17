import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SERVICE_ROLE_KEY) {
  console.error('Error: SUPABASE_SERVICE_ROLE_KEY is required in environment.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  console.log('--- Starting Seed Script ---');

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@pos.pk';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'admin123456';
  const adminName = process.env.SEED_ADMIN_NAME || 'System Admin';

  const cashierEmail = process.env.SEED_CASHIER_EMAIL || 'cashier@pos.pk';
  const cashierPassword = process.env.SEED_CASHIER_PASSWORD || 'cashier123456';
  const cashierName = process.env.SEED_CASHIER_NAME || 'Store Cashier';

  // 1. Create or ensure Admin user
  let adminId: string | null = null;
  const { data: adminUser, error: adminErr } = await supabase.auth.admin.createUser({
    email: adminEmail,
    password: adminPassword,
    email_confirm: true,
    user_metadata: { full_name: adminName, role: 'admin' },
  });

  if (adminErr) {
    if (adminErr.message.includes('already registered')) {
      const { data: existing } = await supabase.from('profiles').select('id').limit(1);
      const { data: usersList } = await supabase.auth.admin.listUsers();
      adminId = usersList.users.find((u) => u.email === adminEmail)?.id || null;
      console.log(`Admin user already exists (${adminEmail})`);
    } else {
      throw adminErr;
    }
  } else {
    adminId = adminUser.user.id;
    console.log(`Created admin user: ${adminEmail}`);
  }

  if (adminId) {
    await supabase.from('profiles').upsert({
      id: adminId,
      full_name: adminName,
      role: 'admin',
      is_active: true,
      updated_at: new Date().toISOString(),
    });
  }

  // 2. Create or ensure Cashier user
  let cashierId: string | null = null;
  const { data: cashierUser, error: cashierErr } = await supabase.auth.admin.createUser({
    email: cashierEmail,
    password: cashierPassword,
    email_confirm: true,
    user_metadata: { full_name: cashierName, role: 'cashier' },
  });

  if (cashierErr) {
    if (cashierErr.message.includes('already registered')) {
      const { data: usersList } = await supabase.auth.admin.listUsers();
      cashierId = usersList.users.find((u) => u.email === cashierEmail)?.id || null;
      console.log(`Cashier user already exists (${cashierEmail})`);
    } else {
      throw cashierErr;
    }
  } else {
    cashierId = cashierUser.user.id;
    console.log(`Created cashier user: ${cashierEmail}`);
  }

  if (cashierId) {
    await supabase.from('profiles').upsert({
      id: cashierId,
      full_name: cashierName,
      role: 'cashier',
      is_active: true,
      updated_at: new Date().toISOString(),
    });
  }

  // 3. Seed default settings
  const { error: settingsErr } = await supabase.from('settings').upsert({
    id: 1,
    business_name: 'Metro POS Store',
    address: 'Commercial Block A, Karachi, Pakistan',
    phone: '+92 300 0000000',
    currency: 'PKR',
    tax_rate_bps: 1800, // 18.00%
    invoice_prefix: 'INV-',
    receipt_footer: 'Thank you for shopping with us! Invoices valid for 7 days.',
    updated_at: new Date().toISOString(),
  });
  if (settingsErr) throw settingsErr;
  console.log('Seeded settings row');

  // 4. Seed categories
  const { data: catGroceries, error: catErr1 } = await supabase
    .from('categories')
    .upsert({ name: 'Groceries', is_active: true }, { onConflict: 'id' })
    .select()
    .single();

  const { data: catBeverages, error: catErr2 } = await supabase
    .from('categories')
    .upsert({ name: 'Beverages', is_active: true }, { onConflict: 'id' })
    .select()
    .single();

  if (catErr1 || catErr2) console.warn('Categories notice:', catErr1?.message || catErr2?.message);
  console.log('Seeded categories');

  // 5. Seed 5 sample products (paisa: 1 PKR = 100 paisa)
  const products = [
    {
      name: 'Spring Mineral Water 500ml',
      sku: 'BEV-WAT-001',
      barcode: '896400000001',
      price_paisa: 6000, // Rs 60.00
      cost_paisa: 4000,  // Rs 40.00
      stock_qty: 120,
      category_id: catBeverages?.id || null,
      is_active: true,
    },
    {
      name: 'Premium Basmati Rice 1kg',
      sku: 'GRO-RIC-001',
      barcode: '896400000002',
      price_paisa: 38000, // Rs 380.00
      cost_paisa: 32000,  // Rs 320.00
      stock_qty: 60,
      category_id: catGroceries?.id || null,
      is_active: true,
    },
    {
      name: 'Dairy Fresh Milk 1L',
      sku: 'GRO-MLK-001',
      barcode: '896400000003',
      price_paisa: 28000, // Rs 280.00
      cost_paisa: 24000,  // Rs 240.00
      stock_qty: 45,
      category_id: catGroceries?.id || null,
      is_active: true,
    },
    {
      name: 'Pure Green Tea 25 Bags',
      sku: 'BEV-TEA-001',
      barcode: '896400000004',
      price_paisa: 24000, // Rs 240.00
      cost_paisa: 19000,  // Rs 190.00
      stock_qty: 75,
      category_id: catBeverages?.id || null,
      is_active: true,
    },
    {
      name: 'Sunflower Cooking Oil 1L',
      sku: 'GRO-OIL-001',
      barcode: '896400000005',
      price_paisa: 52000, // Rs 520.00
      cost_paisa: 46000,  // Rs 460.00
      stock_qty: 35,
      category_id: catGroceries?.id || null,
      is_active: true,
    },
  ];

  for (const prod of products) {
    const { error } = await supabase
      .from('products')
      .upsert(prod, { onConflict: 'sku' });
    if (error) console.error(`Error seeding product ${prod.sku}:`, error.message);
  }
  console.log('Seeded 5 sample products');
  console.log('--- Seed Completed Successfully ---');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
