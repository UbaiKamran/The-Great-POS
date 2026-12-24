-- Tests sign-up security, purchases, credit sales, returns, payments and reports.
-- Any failure raises an exception. Rolls back everything at the end.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'bo_admin@test.pk', '{"full_name":"BO Admin"}'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'bo_cashier@test.pk', '{"full_name":"BO Cashier"}'),
  ('aaaaaaaa-0000-4000-8000-000000000003', 'bo_attacker@test.pk', '{"role":"admin"}');

do $$ begin
  assert (select role = 'cashier' and not is_active from public.profiles
          where id = 'aaaaaaaa-0000-4000-8000-000000000003'), 'self sign-up must not become admin or active';
end $$;

update public.profiles set role = 'admin', is_active = true where id = 'aaaaaaaa-0000-4000-8000-000000000001';
update public.profiles set is_active = true where id = 'aaaaaaaa-0000-4000-8000-000000000002';
insert into public.settings (id, tax_rate_bps) values (1, 1000) on conflict (id) do update set tax_rate_bps = 1000;
insert into public.products (id, name, price_paisa, cost_paisa, stock_qty)
  values ('bbbbbbbb-0000-4000-8000-000000000001', 'BO Item', 10000, 6000, 10);
insert into public.suppliers (id, name) values ('cccccccc-0000-4000-8000-000000000001', 'BO Supplier');
insert into public.customers (id, name) values ('dddddddd-0000-4000-8000-000000000001', 'BO Customer');

create function public.test_fails_with(p_sql text, p_expected text) returns void language plpgsql as $$
begin
  begin execute p_sql;
  exception when others then
    if sqlerrm ilike '%' || p_expected || '%' then return; end if;
    raise exception 'expected "%", got "%"', p_expected, sqlerrm;
  end;
  raise exception 'expected failure "%" but it succeeded: %', p_expected, p_sql;
end $$;
grant execute on function public.test_fails_with(text, text) to authenticated;

-- ── Admin: purchases ──
set local role authenticated;
set local "request.jwt.claims" to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
do $$
declare v_id uuid; v_id2 uuid;
  k uuid := gen_random_uuid();
begin
  v_id := public.create_purchase('cccccccc-0000-4000-8000-000000000001',
    '[{"product_id":"bbbbbbbb-0000-4000-8000-000000000001","qty":10,"unit_cost_paisa":8000}]', 0, 30000, 'cash', 'B1', '', k);
  v_id2 := public.create_purchase('cccccccc-0000-4000-8000-000000000001',
    '[{"product_id":"bbbbbbbb-0000-4000-8000-000000000001","qty":10,"unit_cost_paisa":8000}]', 0, 30000, 'cash', 'B1', '', k);
  assert v_id = v_id2, 'purchase retry must not duplicate';
  assert (select stock_qty = 20 and cost_paisa = 7000 from public.products where id = 'bbbbbbbb-0000-4000-8000-000000000001'),
    'purchase adds stock and averages cost';
  assert (select balance_paisa = 50000 from public.supplier_balances where id = 'cccccccc-0000-4000-8000-000000000001'), 'supplier balance';
  perform public.record_party_payment('supplier', 'cccccccc-0000-4000-8000-000000000001', 20000, 'cash', null);
  assert (select balance_paisa = 30000 from public.supplier_balances where id = 'cccccccc-0000-4000-8000-000000000001'), 'supplier paid down';
end $$;
select public.test_fails_with($q$select public.record_party_payment('supplier','cccccccc-0000-4000-8000-000000000001',30001,'cash',null)$q$, 'more than the balance');
select public.test_fails_with($q$delete from public.products$q$, 'permission denied');
select public.test_fails_with($q$update public.products set stock_qty = 999$q$, 'permission denied');
select public.test_fails_with($q$insert into public.payments(sale_id,method,amount_paisa) values (gen_random_uuid(),'cash',1)$q$, 'permission denied');

-- ── Cashier: credit sale, and what a cashier must not reach ──
set local "request.jwt.claims" to '{"sub":"aaaaaaaa-0000-4000-8000-000000000002","role":"authenticated"}';
do $$
declare v jsonb;
begin
  -- 2 x 100 + 10% tax = 220; pays 50, so 170 goes on account
  v := public.create_sale('[{"product_id":"bbbbbbbb-0000-4000-8000-000000000001","qty":2}]', 'cash', 0,
    'eeeeeeee-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000001', 5000);
  assert (v ->> 'total_paisa')::bigint = 22000, 'sale total includes tax';
  assert (select paid_paisa = 5000 from public.sales where id = (v ->> 'sale_id')::uuid), 'part payment stored';
  assert (public.list_sales() ->> 'count')::int = 1, 'cashier sees only own sales';
  assert (select count(*) = 0 from public.products), 'cashier cannot read the product table (cost prices)';
end $$;
select public.test_fails_with($q$select public.create_sale('[{"product_id":"bbbbbbbb-0000-4000-8000-000000000001","qty":1}]','cash',0,gen_random_uuid(),null,100)$q$, 'CUSTOMER_REQUIRED');
select public.test_fails_with($q$select cost_paisa from public.sale_items$q$, 'permission denied');
select public.test_fails_with($q$select public.report_summary(current_date, current_date)$q$, 'FORBIDDEN');
select public.test_fails_with($q$select public.shop_position()$q$, 'FORBIDDEN');
select public.test_fails_with($q$select public.party_ledger('customer', gen_random_uuid())$q$, 'FORBIDDEN');
select public.test_fails_with($q$select public.reverse_sale(gen_random_uuid(),'voided','x')$q$, 'FORBIDDEN');
select public.test_fails_with($q$select public.cancel_purchase(gen_random_uuid())$q$, 'FORBIDDEN');

-- ── Inactive account ──
set local "request.jwt.claims" to '{"sub":"aaaaaaaa-0000-4000-8000-000000000003","role":"authenticated"}';
select public.test_fails_with($q$select public.pos_catalog()$q$, 'FORBIDDEN');
select public.test_fails_with($q$select public.list_sales()$q$, 'FORBIDDEN');

-- ── Admin: customer account, returns, reports ──
set local "request.jwt.claims" to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
do $$
declare
  v_sale uuid := (select id from public.sales where idempotency_key = 'eeeeeeee-0000-4000-8000-000000000001');
  v_today date := (now() at time zone 'Asia/Karachi')::date;
  v_before jsonb; v_after jsonb;
begin
  assert (select balance_paisa = 17000 from public.customer_balances where id = 'dddddddd-0000-4000-8000-000000000001'), 'customer owes 170';
  perform public.record_party_payment('customer', 'dddddddd-0000-4000-8000-000000000001', 7000, 'cash', null);
  -- both entries share now() inside this transaction, so check the sum rather than the row order
  assert (select sum(added_paisa - paid_paisa) = 10000 from public.party_ledger('customer', 'dddddddd-0000-4000-8000-000000000001')), 'customer ledger';
  assert public.sale_cost(v_sale) = 14000, 'cost snapshot uses average cost';

  v_before := public.report_summary(v_today, v_today);
  assert (select sum(sales_paisa) from public.report_series(v_today, v_today, 'hour')) = (v_before ->> 'sales_paisa')::bigint, 'series matches summary';
  assert (select sum(profit_paisa) from public.report_series(v_today, v_today, 'day'))
    = (v_before ->> 'gross_paisa')::bigint - (v_before ->> 'discount_paisa')::bigint - (v_before ->> 'cogs_paisa')::bigint, 'profit matches summary';

  perform public.reverse_sale(v_sale, 'refunded', 'test');
  assert (select stock_qty = 20 from public.products where id = 'bbbbbbbb-0000-4000-8000-000000000001'), 'refund restocks';
  v_after := public.report_summary(v_today, v_today);
  assert (v_before ->> 'sales_paisa')::bigint - (v_after ->> 'sales_paisa')::bigint = 22000, 'refund leaves sales totals';
end $$;
select public.test_fails_with($q$select public.reverse_sale((select id from public.sales where idempotency_key='eeeeeeee-0000-4000-8000-000000000001'),'voided','again')$q$, 'already');
do $$ begin
  perform public.cancel_purchase((select id from public.purchases where supplier_id = 'cccccccc-0000-4000-8000-000000000001'));
  assert (select stock_qty = 10 and cost_paisa = 6000 from public.products where id = 'bbbbbbbb-0000-4000-8000-000000000001'), 'cancel restores stock and cost';
end $$;

-- ── Signed out ──
set local role anon;
do $$ begin
  begin perform public.pos_catalog(); raise exception 'anon reached pos_catalog';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.settings; raise exception 'anon read settings';
  exception when insufficient_privilege then null; end;
end $$;

do $$ begin raise notice 'ALL BACK OFFICE TESTS PASS'; end $$;
rollback;
