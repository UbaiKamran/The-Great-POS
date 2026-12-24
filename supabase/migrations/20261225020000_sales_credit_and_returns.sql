-- Sales: customers, credit (udhaar), cost snapshots, and void/refund.

alter table public.sales
  add column customer_id uuid references public.customers(id),
  add column payment_method public.payment_method not null default 'cash',
  add column paid_paisa bigint not null default 0,
  add column tendered_paisa bigint,
  add column reversed_at timestamptz,
  add column reversed_by uuid references public.profiles(id),
  add column reversal_reason text;

update public.sales s set paid_paisa = s.total_paisa;
update public.sales s set payment_method = p.method from public.payments p where p.sale_id = s.id;
alter table public.sales
  add constraint sales_paid_check check (paid_paisa >= 0 and paid_paisa <= total_paisa);

-- Cost at time of sale, so profit reports stay right when costs change.
alter table public.sale_items
  add column cost_paisa bigint not null default 0 check (cost_paisa >= 0);
-- Older sales did not record cost; today's cost is the best available estimate.
update public.sale_items i set cost_paisa = p.cost_paisa from public.products p where p.id = i.product_id;

create index on public.sales (created_at desc);
create index on public.sales (customer_id);
create index on public.sales (cashier_id);
create index on public.sale_items (sale_id);
create index on public.sale_items (product_id);
create index on public.payments (sale_id);

drop function public.create_sale(jsonb, text, bigint, uuid);

-- p_tendered_paisa: money handed over. null means paid in full.
-- Anything short of the total goes on the customer's account.
create function public.create_sale(
  p_items jsonb,
  p_payment_method text,
  p_discount_paisa bigint,
  p_idempotency_key uuid,
  p_customer_id uuid default null,
  p_tendered_paisa bigint default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller uuid := auth.uid();
  v_role public.user_role;
  v_active boolean;
  v_existing public.sales;
  v_tax_bps integer := 0;
  v_prefix text := 'INV-';
  v_subtotal bigint := 0;
  v_tax bigint := 0;
  v_total bigint;
  v_paid bigint;
  v_sale_id uuid := gen_random_uuid();
  v_invoice text;
  r record;
begin
  if v_caller is null then raise exception 'UNAUTHENTICATED: must be logged in'; end if;
  select role, is_active into v_role, v_active from public.profiles where id = v_caller;
  if not found or not v_active then raise exception 'FORBIDDEN: account is inactive'; end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) not between 1 and 100 then
    raise exception 'INVALID_INPUT: a sale needs between 1 and 100 items';
  end if;
  if p_payment_method is null or p_payment_method not in ('cash', 'card', 'online') then
    raise exception 'INVALID_INPUT: payment method must be cash, card or online';
  end if;
  if p_discount_paisa is null or p_discount_paisa < 0 then
    raise exception 'INVALID_INPUT: discount must be 0 or more';
  end if;
  if p_tendered_paisa < 0 then
    raise exception 'INVALID_INPUT: amount received must be 0 or more';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_items) as i(product_id uuid, qty integer)
    where product_id is null or qty is null or qty not between 1 and 1000
  ) then
    raise exception 'INVALID_INPUT: quantity must be between 1 and 1000';
  end if;

  if p_idempotency_key is not null then
    -- Serialises double-clicks and retries of the same checkout.
    perform pg_advisory_xact_lock(hashtextextended(p_idempotency_key::text, 0));
    select * into v_existing from public.sales where idempotency_key = p_idempotency_key;
    if found then
      if v_existing.cashier_id <> v_caller then
        raise exception 'CONFLICT: idempotency key belongs to another user';
      end if;
      return jsonb_build_object('sale_id', v_existing.id, 'invoice_no', v_existing.invoice_no,
                                'total_paisa', v_existing.total_paisa);
    end if;
  end if;

  if p_customer_id is not null then
    perform 1 from public.customers where id = p_customer_id and is_active;
    if not found then raise exception 'INVALID_INPUT: customer not found'; end if;
  end if;

  select tax_rate_bps, invoice_prefix into v_tax_bps, v_prefix from public.settings where id = 1;
  v_tax_bps := coalesce(v_tax_bps, 0);
  v_prefix := coalesce(v_prefix, 'INV-');

  -- Lock products in a fixed order so two tills cannot deadlock.
  perform p.id from public.products p
  where p.id in (select product_id from jsonb_to_recordset(p_items) as i(product_id uuid))
  order by p.id for update;

  for r in
    select i.product_id, i.qty, p.name, p.price_paisa, p.stock_qty, p.is_active
    from (select product_id, sum(qty)::integer as qty
          from jsonb_to_recordset(p_items) as x(product_id uuid, qty integer) group by 1) i
    left join public.products p on p.id = i.product_id
  loop
    if r.name is null then raise exception 'INVALID_INPUT: product not found'; end if;
    if not r.is_active then raise exception 'INACTIVE_PRODUCT: "%" is no longer for sale', r.name; end if;
    if r.stock_qty < r.qty then
      raise exception 'INSUFFICIENT_STOCK: only % of "%" left', r.stock_qty, r.name;
    end if;
    v_subtotal := v_subtotal + r.price_paisa * r.qty;
    v_tax := v_tax + round((r.price_paisa * r.qty)::numeric * v_tax_bps / 10000);
  end loop;

  if p_discount_paisa > v_subtotal then
    raise exception 'DISCOUNT_TOO_HIGH: discount is more than the subtotal';
  end if;
  if v_role <> 'admin' and p_discount_paisa > v_subtotal / 10 then
    raise exception 'DISCOUNT_TOO_HIGH: cashiers can give up to 10%% discount';
  end if;

  v_total := v_subtotal - p_discount_paisa + v_tax;
  v_paid := least(coalesce(p_tendered_paisa, v_total), v_total);
  if v_paid < v_total and p_customer_id is null then
    raise exception 'CUSTOMER_REQUIRED: choose a customer to sell on credit';
  end if;

  v_invoice := v_prefix || nextval('public.invoice_seq')::text;
  insert into public.sales (
    id, invoice_no, cashier_id, customer_id, subtotal_paisa, discount_paisa, tax_paisa, total_paisa,
    paid_paisa, tendered_paisa, payment_method, status, idempotency_key
  ) values (
    v_sale_id, v_invoice, v_caller, p_customer_id, v_subtotal, p_discount_paisa, v_tax, v_total,
    v_paid, p_tendered_paisa, p_payment_method::public.payment_method, 'completed', p_idempotency_key
  );

  for r in
    select product_id, sum(qty)::integer as qty
    from jsonb_to_recordset(p_items) as x(product_id uuid, qty integer) group by 1 order by 1
  loop
    insert into public.sale_items (sale_id, product_id, product_name, unit_price_paisa, cost_paisa, tax_paisa, qty)
    select v_sale_id, p.id, p.name, p.price_paisa, p.cost_paisa,
           round((p.price_paisa * r.qty)::numeric * v_tax_bps / 10000), r.qty
    from public.products p where p.id = r.product_id;

    insert into public.stock_movements (product_id, change_qty, reason, ref_sale_id, created_by)
    values (r.product_id, -r.qty, 'sale', v_sale_id, v_caller);

    update public.products set stock_qty = stock_qty - r.qty, updated_at = now() where id = r.product_id;
  end loop;

  if v_paid > 0 or v_total = 0 then
    insert into public.payments (sale_id, method, amount_paisa)
    values (v_sale_id, p_payment_method::public.payment_method, v_paid);
  end if;

  return jsonb_build_object('sale_id', v_sale_id, 'invoice_no', v_invoice, 'total_paisa', v_total);
end;
$$;

-- Void (mistake) or refund (goods returned). Both put the stock back.
create function public.reverse_sale(p_sale_id uuid, p_kind text, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status public.sale_status;
  r record;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN: admin only'; end if;
  if p_kind is null or p_kind not in ('voided', 'refunded') then
    raise exception 'INVALID_INPUT: choose void or refund';
  end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'INVALID_INPUT: a reason is required'; end if;

  select status into v_status from public.sales where id = p_sale_id for update;
  if not found then raise exception 'INVALID_INPUT: sale not found'; end if;
  if v_status <> 'completed' then raise exception 'INVALID_INPUT: sale is already %', v_status; end if;

  for r in
    select product_id, qty from public.sale_items
    where sale_id = p_sale_id and product_id is not null order by product_id
  loop
    update public.products set stock_qty = stock_qty + r.qty, updated_at = now() where id = r.product_id;
    insert into public.stock_movements (product_id, change_qty, reason, ref_sale_id, created_by)
    values (r.product_id, r.qty, 'sale ' || p_kind, p_sale_id, auth.uid());
  end loop;

  update public.sales
  set status = p_kind::public.sale_status, reversed_at = now(), reversed_by = auth.uid(),
      reversal_reason = trim(p_reason)
  where id = p_sale_id;
end;
$$;

-- Balances. security_invoker keeps the caller's RLS in force.
create view public.customer_balances with (security_invoker = true) as
select c.id, c.name, c.phone, c.address, c.is_active, c.created_at,
       coalesce(s.orders, 0) as orders,
       coalesce(s.sales_paisa, 0) as sales_paisa,
       coalesce(s.credit_paisa, 0) - coalesce(p.paid_paisa, 0) as balance_paisa,
       s.last_sale_at
from public.customers c
left join (
  select customer_id, count(*)::integer as orders, sum(total_paisa)::bigint as sales_paisa,
         sum(total_paisa - paid_paisa)::bigint as credit_paisa, max(created_at) as last_sale_at
  from public.sales where status = 'completed' and customer_id is not null group by 1
) s on s.customer_id = c.id
left join (
  select customer_id, sum(amount_paisa)::bigint as paid_paisa from public.customer_payments group by 1
) p on p.customer_id = c.id;

create view public.supplier_balances with (security_invoker = true) as
select c.id, c.name, c.contact_person, c.phone, c.address, c.is_active, c.created_at,
       coalesce(s.orders, 0) as orders,
       coalesce(s.purchases_paisa, 0) as purchases_paisa,
       coalesce(s.credit_paisa, 0) - coalesce(p.paid_paisa, 0) as balance_paisa,
       s.last_purchase_at
from public.suppliers c
left join (
  select supplier_id, count(*)::integer as orders, sum(total_paisa)::bigint as purchases_paisa,
         sum(total_paisa - paid_paisa)::bigint as credit_paisa, max(created_at) as last_purchase_at
  from public.purchases where status = 'received' group by 1
) s on s.supplier_id = c.id
left join (
  select supplier_id, sum(amount_paisa)::bigint as paid_paisa from public.supplier_payments group by 1
) p on p.supplier_id = c.id;

-- Record money received from a customer or paid to a supplier.
create function public.record_party_payment(
  p_party text, p_party_id uuid, p_amount_paisa bigint, p_method public.payment_method, p_note text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance bigint;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN: admin only'; end if;
  if p_amount_paisa is null or p_amount_paisa <= 0 then
    raise exception 'INVALID_INPUT: amount must be more than 0';
  end if;

  if p_party = 'customer' then
    perform 1 from public.customers where id = p_party_id for update;
    select balance_paisa into v_balance from public.customer_balances where id = p_party_id;
  elsif p_party = 'supplier' then
    perform 1 from public.suppliers where id = p_party_id for update;
    select balance_paisa into v_balance from public.supplier_balances where id = p_party_id;
  end if;
  if v_balance is null then raise exception 'INVALID_INPUT: account not found'; end if;
  if p_amount_paisa > v_balance then
    raise exception 'INVALID_INPUT: amount is more than the balance due';
  end if;

  if p_party = 'customer' then
    insert into public.customer_payments (customer_id, amount_paisa, method, note, created_by)
    values (p_party_id, p_amount_paisa, p_method, nullif(trim(p_note), ''), auth.uid());
  else
    insert into public.supplier_payments (supplier_id, amount_paisa, method, note, created_by)
    values (p_party_id, p_amount_paisa, p_method, nullif(trim(p_note), ''), auth.uid());
  end if;
end;
$$;
