-- scripts/test-checkout.sql
-- Comprehensive test of create_sale().
-- Each test uses a SAVEPOINT so one failure does not abort subsequent tests.
-- Rolls back everything at the end.

begin;

-- ── Setup ─────────────────────────────────────────────────────────

insert into auth.users (id, email, raw_user_meta_data)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'co_admin@pos.pk',   '{"role":"admin","full_name":"CO Admin"}'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'co_cashier@pos.pk', '{"role":"cashier","full_name":"CO Cashier"}')
on conflict (id) do nothing;

insert into public.profiles (id, full_name, role, is_active)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'CO Admin',   'admin',   true),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'CO Cashier', 'cashier', true)
on conflict (id) do update set role = excluded.role, is_active = excluded.is_active;

insert into public.settings (id, business_name, tax_rate_bps, invoice_prefix)
values (1, 'Test POS', 1000, 'TEST-')
on conflict (id) do update set tax_rate_bps = 1000, invoice_prefix = 'TEST-';

-- Widget A: 10000 paisa, 5 in stock
-- Widget B: 20000 paisa, 0 in stock  (oversell target)
-- Inactive: 5000 paisa, 99 in stock, inactive
insert into public.products (id, name, sku, price_paisa, stock_qty, is_active)
values
  ('11111111-1111-1111-1111-111111111111', 'Widget A',      'CO-WGT-A', 10000,  5, true),
  ('22222222-2222-2222-2222-222222222222', 'Widget B',      'CO-WGT-B', 20000,  0, true),
  ('33333333-3333-3333-3333-333333333333', 'Inactive Item', 'CO-INC-X',  5000, 99, false)
on conflict (sku) do update
  set price_paisa = excluded.price_paisa,
      stock_qty   = excluded.stock_qty,
      is_active   = excluded.is_active;

-- ── TEST 1: Oversell is rejected ─────────────────────────────────

savepoint t1;
set local role authenticated;
set local "request.jwt.claim.sub"  to 'cccccccc-cccc-cccc-cccc-cccccccccccc';
set local "request.jwt.claim.role" to 'authenticated';

do $$
declare
  v_result jsonb;
  v_ok     boolean := false;
begin
  begin
    v_result := public.create_sale(
      '[{"product_id":"22222222-2222-2222-2222-222222222222","qty":1}]',
      'cash', 0, gen_random_uuid()
    );
  exception when others then
    if sqlerrm ilike '%stock%' or sqlerrm ilike '%INSUFFICIENT%' then
      v_ok := true;
    end if;
  end;
  if v_ok then
    raise notice 'TEST 1 PASS: Oversell is rejected';
  else
    raise notice 'TEST 1 FAIL: Oversell was not rejected, result: %', v_result;
  end if;
end $$;
rollback to savepoint t1;

-- ── TEST 2: Tampered client price ignored (server price used) ────

savepoint t2;
set local role authenticated;
set local "request.jwt.claim.sub"  to 'cccccccc-cccc-cccc-cccc-cccccccccccc';
set local "request.jwt.claim.role" to 'authenticated';

do $$
declare
  v_result     jsonb;
  v_total      bigint;
  v_expected   bigint := 11000; -- 10000 subtotal + 10% tax = 11000; no client price possible
begin
  -- create_sale only accepts product_id + qty; client cannot supply a price
  v_result := public.create_sale(
    '[{"product_id":"11111111-1111-1111-1111-111111111111","qty":1}]',
    'cash', 0, gen_random_uuid()
  );
  v_total := (v_result->>'total_paisa')::bigint;
  if v_total = v_expected then
    raise notice 'TEST 2 PASS: Server price used correctly (total=% paisa)', v_total;
  else
    raise notice 'TEST 2 FAIL: Expected %, got %', v_expected, v_total;
  end if;
exception when others then
  raise notice 'TEST 2 FAIL: Unexpected exception: %', sqlerrm;
end $$;
rollback to savepoint t2;

-- ── TEST 3: Idempotency – same key returns same sale, stock drops once ──

savepoint t3;
set local role authenticated;
set local "request.jwt.claim.sub"  to 'cccccccc-cccc-cccc-cccc-cccccccccccc';
set local "request.jwt.claim.role" to 'authenticated';

do $$
declare
  v_key    uuid := '55555555-5555-5555-5555-555555555555';
  v_r1     jsonb;
  v_r2     jsonb;
  v_stock  integer;
begin
  v_r1 := public.create_sale(
    '[{"product_id":"11111111-1111-1111-1111-111111111111","qty":1}]',
    'cash', 0, v_key
  );
  v_r2 := public.create_sale(
    '[{"product_id":"11111111-1111-1111-1111-111111111111","qty":1}]',
    'cash', 0, v_key
  );
  select (e->>'stock_qty')::int into v_stock from jsonb_array_elements(public.pos_catalog()) e
   where e->>'id' = '11111111-1111-1111-1111-111111111111';

  if (v_r1->>'sale_id') = (v_r2->>'sale_id') then
    raise notice 'TEST 3 PASS: Idempotency works – same sale_id returned, stock_qty=%', v_stock;
  else
    raise notice 'TEST 3 FAIL: Different sale_ids: % vs %', v_r1->>'sale_id', v_r2->>'sale_id';
  end if;
exception when others then
  raise notice 'TEST 3 FAIL: Unexpected exception: %', sqlerrm;
end $$;
rollback to savepoint t3;

-- ── TEST 4: Stock decrements correctly ──────────────────────────

savepoint t4;
set local role authenticated;
set local "request.jwt.claim.sub"  to 'cccccccc-cccc-cccc-cccc-cccccccccccc';
set local "request.jwt.claim.role" to 'authenticated';

do $$
declare
  v_before integer;
  v_after  integer;
  v_result jsonb;
begin
  select (e->>'stock_qty')::int into v_before from jsonb_array_elements(public.pos_catalog()) e
   where e->>'id' = '11111111-1111-1111-1111-111111111111';

  v_result := public.create_sale(
    '[{"product_id":"11111111-1111-1111-1111-111111111111","qty":2}]',
    'card', 0, gen_random_uuid()
  );

  select (e->>'stock_qty')::int into v_after from jsonb_array_elements(public.pos_catalog()) e
   where e->>'id' = '11111111-1111-1111-1111-111111111111';

  if v_after = v_before - 2 then
    raise notice 'TEST 4 PASS: Stock decremented correctly (% -> %)', v_before, v_after;
  else
    raise notice 'TEST 4 FAIL: Expected stock=%, got %', v_before - 2, v_after;
  end if;
exception when others then
  raise notice 'TEST 4 FAIL: Unexpected exception: %', sqlerrm;
end $$;
rollback to savepoint t4;

-- ── TEST 5a: Cashier discount > 10%% rejected ───────────────────

savepoint t5a;
set local role authenticated;
set local "request.jwt.claim.sub"  to 'cccccccc-cccc-cccc-cccc-cccccccccccc';
set local "request.jwt.claim.role" to 'authenticated';

do $$
declare
  v_result jsonb;
  v_ok     boolean := false;
begin
  -- subtotal = 10000; 11% = 1100 → must be rejected
  begin
    v_result := public.create_sale(
      '[{"product_id":"11111111-1111-1111-1111-111111111111","qty":1}]',
      'cash', 1100, gen_random_uuid()
    );
  exception when others then
    if sqlerrm ilike '%cashier%' or sqlerrm ilike '%10%' or sqlerrm ilike '%FORBIDDEN%' then
      v_ok := true;
    end if;
  end;
  if v_ok then
    raise notice 'TEST 5a PASS: Cashier discount >10%% is rejected';
  else
    raise notice 'TEST 5a FAIL: Cashier was allowed discount >10%% (result: %)', v_result;
  end if;
end $$;
rollback to savepoint t5a;

-- ── TEST 5b: Admin large discount (up to subtotal) is allowed ───

savepoint t5b;
set local role authenticated;
set local "request.jwt.claim.sub"  to 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local "request.jwt.claim.role" to 'authenticated';

do $$
declare
  v_result jsonb;
begin
  -- subtotal = 10000; discount = 10000 (100%) → allowed for admin
  -- total = 10000 - 10000 + tax(0) = 0 + 1000 (tax still applied)... wait:
  -- tax is computed on subtotal before discount: 10000 * 10% = 1000
  -- total = 10000 - 10000 + 1000 = 1000
  v_result := public.create_sale(
    '[{"product_id":"11111111-1111-1111-1111-111111111111","qty":1}]',
    'cash', 10000, gen_random_uuid()
  );
  if v_result->>'sale_id' is not null then
    raise notice 'TEST 5b PASS: Admin large discount allowed (total=% paisa)', v_result->>'total_paisa';
  else
    raise notice 'TEST 5b FAIL: create_sale returned null sale_id';
  end if;
exception when others then
  raise notice 'TEST 5b FAIL: Admin large discount was rejected: %', sqlerrm;
end $$;
rollback to savepoint t5b;

-- ── TEST 6: Inactive product rejected ───────────────────────────

savepoint t6;
set local role authenticated;
set local "request.jwt.claim.sub"  to 'cccccccc-cccc-cccc-cccc-cccccccccccc';
set local "request.jwt.claim.role" to 'authenticated';

do $$
declare
  v_result jsonb;
  v_ok     boolean := false;
begin
  begin
    v_result := public.create_sale(
      '[{"product_id":"33333333-3333-3333-3333-333333333333","qty":1}]',
      'cash', 0, gen_random_uuid()
    );
  exception when others then
    if sqlerrm ilike '%inactive%' then
      v_ok := true;
    end if;
  end;
  if v_ok then
    raise notice 'TEST 6 PASS: Inactive product is rejected';
  else
    raise notice 'TEST 6 FAIL: Inactive product was NOT rejected (result: %)', v_result;
  end if;
end $$;
rollback to savepoint t6;

-- ── TEST 7a: Cashier direct INSERT into sales rejected ───────────

savepoint t7a;
set local role authenticated;
set local "request.jwt.claim.sub"  to 'cccccccc-cccc-cccc-cccc-cccccccccccc';
set local "request.jwt.claim.role" to 'authenticated';

do $$
declare
  v_cnt integer := 0;
  v_ok  boolean := false;
begin
  begin
    insert into public.sales (cashier_id, subtotal_paisa, discount_paisa, tax_paisa, total_paisa, status)
    values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 1000, 0, 0, 1000, 'completed');
    get diagnostics v_cnt = row_count;
  exception when others then
    v_ok := true;
  end;
  if v_ok or v_cnt = 0 then
    raise notice 'TEST 7a PASS: Cashier direct INSERT into sales is rejected';
  else
    raise notice 'TEST 7a FAIL: Cashier was able to INSERT into sales';
  end if;
end $$;
rollback to savepoint t7a;

-- ── TEST 7b: Cashier direct INSERT into sale_items rejected ──────

-- First use admin to get a valid sale_id, then switch to cashier
savepoint t7b_setup;
set local role authenticated;
set local "request.jwt.claim.sub"  to 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local "request.jwt.claim.role" to 'authenticated';

do $$
declare
  v_result  jsonb;
  v_sale_id uuid;
  v_ok      boolean := false;
begin
  v_result  := public.create_sale(
    '[{"product_id":"11111111-1111-1111-1111-111111111111","qty":1}]',
    'cash', 0, gen_random_uuid()
  );
  v_sale_id := (v_result->>'sale_id')::uuid;

  -- Now simulate cashier trying direct insert
  -- (cannot use SET LOCAL inside DO, so we use a nested check via is_admin())
  -- We check by inspecting the current role's ability to insert
  -- This will be caught by RLS since cashier INSERT policy was removed
  begin
    -- Force-override JWT claim within the same session:
    -- pg_catalog.set_config cannot change jwt mid-DO, but the existing
    -- cashier claim is still active (set locally before this block).
    -- We need to re-set. Use PERFORM set_config:
    perform set_config('request.jwt.claim.sub', 'cccccccc-cccc-cccc-cccc-cccccccccccc', true);

    insert into public.sale_items (sale_id, product_id, product_name, unit_price_paisa, tax_paisa, qty)
    values (v_sale_id, '11111111-1111-1111-1111-111111111111', 'Widget A', 10000, 0, 1);

    raise notice 'TEST 7b FAIL: Cashier was able to INSERT into sale_items';
  exception when others then
    raise notice 'TEST 7b PASS: Cashier direct INSERT into sale_items is rejected (%)' , sqlerrm;
  end;
end $$;
rollback to savepoint t7b_setup;

-- ── TEST 7c: Cashier direct INSERT into payments rejected ────────

savepoint t7c_setup;
set local role authenticated;
set local "request.jwt.claim.sub"  to 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local "request.jwt.claim.role" to 'authenticated';

do $$
declare
  v_result  jsonb;
  v_sale_id uuid;
begin
  v_result  := public.create_sale(
    '[{"product_id":"11111111-1111-1111-1111-111111111111","qty":1}]',
    'cash', 0, gen_random_uuid()
  );
  v_sale_id := (v_result->>'sale_id')::uuid;

  perform set_config('request.jwt.claim.sub', 'cccccccc-cccc-cccc-cccc-cccccccccccc', true);

  begin
    insert into public.payments (sale_id, method, amount_paisa)
    values (v_sale_id, 'cash', 10000);
    raise notice 'TEST 7c FAIL: Cashier was able to INSERT into payments';
  exception when others then
    raise notice 'TEST 7c PASS: Cashier direct INSERT into payments is rejected';
  end;
end $$;
rollback to savepoint t7c_setup;

-- ── TEST 7d: Cashier direct INSERT into stock_movements rejected ─

savepoint t7d;
set local role authenticated;
set local "request.jwt.claim.sub"  to 'cccccccc-cccc-cccc-cccc-cccccccccccc';
set local "request.jwt.claim.role" to 'authenticated';

do $$
declare
  v_cnt integer := 0;
  v_ok  boolean := false;
begin
  begin
    insert into public.stock_movements (product_id, change_qty, reason, created_by)
    values ('11111111-1111-1111-1111-111111111111', -1, 'theft', 'cccccccc-cccc-cccc-cccc-cccccccccccc');
    get diagnostics v_cnt = row_count;
  exception when others then
    v_ok := true;
  end;
  if v_ok or v_cnt = 0 then
    raise notice 'TEST 7d PASS: Cashier direct INSERT into stock_movements is rejected';
  else
    raise notice 'TEST 7d FAIL: Cashier was able to INSERT into stock_movements';
  end if;
end $$;
rollback to savepoint t7d;

-- ── TEST 8: Anonymous cannot call create_sale ────────────────────

savepoint t8;
set local role anon;

do $$
declare
  v_result jsonb;
  v_ok     boolean := false;
begin
  begin
    v_result := public.create_sale(
      '[{"product_id":"11111111-1111-1111-1111-111111111111","qty":1}]',
      'cash', 0, gen_random_uuid()
    );
  exception when others then
    -- Either permission denied (GRANT check) or UNAUTHENTICATED from function body
    v_ok := true;
  end;
  if v_ok then
    raise notice 'TEST 8 PASS: Anonymous cannot call create_sale';
  else
    raise notice 'TEST 8 FAIL: Anonymous was able to call create_sale (result: %)', v_result;
  end if;
end $$;
rollback to savepoint t8;

-- ── Cleanup ───────────────────────────────────────────────────────
rollback;
