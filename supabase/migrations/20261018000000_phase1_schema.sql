-- Phase 1 POS Schema Migration

-- Types & Enums
create type public.user_role as enum ('admin', 'cashier');
create type public.sale_status as enum ('completed', 'voided', 'refunded');
create type public.payment_method as enum ('cash', 'card', 'online');

-- 1. Profiles table
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.user_role not null default 'cashier',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Settings table (single-row pattern)
create table public.settings (
  id integer primary key default 1 check (id = 1),
  business_name text not null default 'POS Retail',
  address text default '',
  phone text default '',
  currency text not null default 'PKR',
  tax_rate_bps integer not null default 0 check (tax_rate_bps >= 0),
  invoice_prefix text not null default 'INV-',
  receipt_footer text default 'Thank you for your visit!',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Categories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text unique,
  barcode text unique,
  price_paisa bigint not null check (price_paisa >= 0),
  cost_paisa bigint not null default 0 check (cost_paisa >= 0),
  stock_qty integer not null default 0,
  category_id uuid references public.categories(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Sequence & Sales table
create sequence public.invoice_seq start 1001;

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  invoice_no text not null default ('INV-' || nextval('public.invoice_seq')::text) unique,
  cashier_id uuid not null references public.profiles(id),
  subtotal_paisa bigint not null check (subtotal_paisa >= 0),
  discount_paisa bigint not null default 0 check (discount_paisa >= 0),
  tax_paisa bigint not null default 0 check (tax_paisa >= 0),
  total_paisa bigint not null check (total_paisa >= 0),
  status public.sale_status not null default 'completed',
  created_at timestamptz not null default now()
);

-- 6. Sale Items (Snapshot at time of sale)
create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price_paisa bigint not null check (unit_price_paisa >= 0),
  tax_paisa bigint not null default 0 check (tax_paisa >= 0),
  qty integer not null check (qty > 0),
  created_at timestamptz not null default now()
);

-- 7. Payments
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  method public.payment_method not null,
  amount_paisa bigint not null check (amount_paisa >= 0),
  created_at timestamptz not null default now()
);

-- 8. Stock Movements
create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  change_qty integer not null,
  reason text not null,
  ref_sale_id uuid references public.sales(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Function & Trigger: Auto-create profile row for new auth users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  assigned_role public.user_role;
begin
  begin
    assigned_role := coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'cashier'::public.user_role);
  exception when others then
    assigned_role := 'cashier'::public.user_role;
  end;

  insert into public.profiles (id, full_name, role, is_active)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), 'Staff'),
    assigned_role,
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper function: is_admin()
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    (select role = 'admin' and is_active = true
     from public.profiles
     where id = auth.uid()),
    false
  );
$$;

-- Enable RLS on every table
alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.payments enable row level security;
alter table public.stock_movements enable row level security;

-- Profiles policies
create policy "Admin full access on profiles"
  on public.profiles
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Users can read own profile"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

-- Settings policies
create policy "Admin full access on settings"
  on public.settings
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Authenticated users can read settings"
  on public.settings
  for select
  to authenticated
  using (true);

-- Categories policies
create policy "Admin full access on categories"
  on public.categories
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Cashier can read active categories"
  on public.categories
  for select
  to authenticated
  using (is_active = true);

-- Products policies
create policy "Admin full access on products"
  on public.products
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Cashier can read active products"
  on public.products
  for select
  to authenticated
  using (is_active = true);

-- Sales policies
create policy "Admin full access on sales"
  on public.sales
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Cashier can insert own sales"
  on public.sales
  for insert
  to authenticated
  with check (cashier_id = auth.uid());

create policy "Cashier can read own sales"
  on public.sales
  for select
  to authenticated
  using (cashier_id = auth.uid());

-- Sale Items policies
create policy "Admin full access on sale_items"
  on public.sale_items
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Cashier can insert sale_items for own sales"
  on public.sale_items
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.sales s
      where s.id = sale_items.sale_id and s.cashier_id = auth.uid()
    )
  );

create policy "Cashier can read sale_items for own sales"
  on public.sale_items
  for select
  to authenticated
  using (
    exists (
      select 1 from public.sales s
      where s.id = sale_items.sale_id and s.cashier_id = auth.uid()
    )
  );

-- Payments policies
create policy "Admin full access on payments"
  on public.payments
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Cashier can insert payments for own sales"
  on public.payments
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.sales s
      where s.id = payments.sale_id and s.cashier_id = auth.uid()
    )
  );

create policy "Cashier can read payments for own sales"
  on public.payments
  for select
  to authenticated
  using (
    exists (
      select 1 from public.sales s
      where s.id = payments.sale_id and s.cashier_id = auth.uid()
    )
  );

-- Stock Movements policies
create policy "Admin full access on stock_movements"
  on public.stock_movements
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Cashier can insert stock movements"
  on public.stock_movements
  for insert
  to authenticated
  with check (created_by = auth.uid());

create policy "Cashier can view stock movements created by self"
  on public.stock_movements
  for select
  to authenticated
  using (created_by = auth.uid());
