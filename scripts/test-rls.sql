-- RLS Verification Test Script
-- Proves:
-- 1. Cashier cannot read other users' profiles (admin-only / own-only).
-- 2. Cashier cannot update product price.

begin;

-- Create temporary test users in auth.users
insert into auth.users (id, email, raw_user_meta_data)
values
  ('11111111-1111-1111-1111-111111111111', 'test_admin@pos.pk', '{"role":"admin","full_name":"Test Admin"}'),
  ('22222222-2222-2222-2222-222222222222', 'test_cashier@pos.pk', '{"role":"cashier","full_name":"Test Cashier"}')
on conflict (id) do nothing;

-- Ensure profiles exist
insert into public.profiles (id, full_name, role, is_active)
values
  ('11111111-1111-1111-1111-111111111111', 'Test Admin', 'admin', true),
  ('22222222-2222-2222-2222-222222222222', 'Test Cashier', 'cashier', true)
on conflict (id) do update set role = excluded.role;

-- Ensure a test product exists
insert into public.products (id, name, sku, price_paisa, cost_paisa, stock_qty, is_active)
values ('33333333-3333-3333-3333-333333333333', 'Test Soda', 'TEST-SODA', 5000, 3000, 10, true)
on conflict (sku) do nothing;

-- TEST 1: Act as Cashier and try to read Admin profile
set local role authenticated;
set local "request.jwt.claim.sub" to '22222222-2222-2222-2222-222222222222';
set local "request.jwt.claim.role" to 'authenticated';

do $$
declare
  admin_count integer;
begin
  select count(*) into admin_count
  from public.profiles
  where id = '11111111-1111-1111-1111-111111111111';

  if admin_count > 0 then
    raise exception 'RLS FAILURE: Cashier was able to read Admin profile!';
  else
    raise notice 'RLS SUCCESS: Cashier cannot read Admin profile (returned 0 rows).';
  end if;
end;
$$;

-- TEST 2: Act as Cashier and try to update product price
do $$
declare
  updated_rows integer;
begin
  update public.products
  set price_paisa = 99999
  where sku = 'TEST-SODA';

  get diagnostics updated_rows = row_count;

  if updated_rows > 0 then
    raise exception 'RLS FAILURE: Cashier was able to update product price!';
  else
    raise notice 'RLS SUCCESS: Cashier cannot update product price (0 rows affected).';
  end if;
end;
$$;

rollback;
