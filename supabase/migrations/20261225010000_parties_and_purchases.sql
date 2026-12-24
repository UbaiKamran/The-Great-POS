-- Customers, suppliers, purchases and expenses.

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  phone text,
  address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  contact_person text,
  phone text,
  address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customer_payments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id),
  amount_paisa bigint not null check (amount_paisa > 0),
  method public.payment_method not null,
  note text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create type public.purchase_status as enum ('received', 'cancelled');
create sequence public.purchase_seq start 1001;

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  purchase_no text not null unique default ('PUR-' || nextval('public.purchase_seq')::text),
  supplier_id uuid not null references public.suppliers(id),
  bill_no text,
  subtotal_paisa bigint not null check (subtotal_paisa >= 0),
  discount_paisa bigint not null default 0 check (discount_paisa >= 0),
  total_paisa bigint not null check (total_paisa >= 0),
  paid_paisa bigint not null default 0 check (paid_paisa >= 0 and paid_paisa <= total_paisa),
  payment_method public.payment_method not null default 'cash',
  status public.purchase_status not null default 'received',
  note text,
  idempotency_key uuid unique,
  created_by uuid references public.profiles(id),
  cancelled_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.purchases(id),
  product_id uuid not null references public.products(id),
  product_name text not null,
  qty integer not null check (qty > 0),
  unit_cost_paisa bigint not null check (unit_cost_paisa >= 0)
);

create table public.supplier_payments (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers(id),
  amount_paisa bigint not null check (amount_paisa > 0),
  method public.payment_method not null,
  note text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null check (length(trim(category)) > 0),
  amount_paisa bigint not null check (amount_paisa > 0),
  note text,
  spent_on date not null default (now() at time zone 'Asia/Karachi')::date,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index on public.customer_payments (customer_id);
create index on public.supplier_payments (supplier_id);
create index on public.purchases (supplier_id);
create index on public.purchases (created_at desc);
create index on public.purchase_items (purchase_id);
create index on public.purchase_items (product_id);
create index on public.expenses (spent_on);

alter table public.stock_movements
  add column ref_purchase_id uuid references public.purchases(id);
create index on public.stock_movements (created_at desc);

alter table public.customers enable row level security;
alter table public.suppliers enable row level security;
alter table public.customer_payments enable row level security;
alter table public.purchases enable row level security;
alter table public.purchase_items enable row level security;
alter table public.supplier_payments enable row level security;
alter table public.expenses enable row level security;

create policy "Admin manages customers" on public.customers for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Staff read active customers" on public.customers for select to authenticated
  using (is_active and (select public.is_staff()));
create policy "Staff add customers" on public.customers for insert to authenticated
  with check (is_active and (select public.is_staff()));
create policy "Admin manages suppliers" on public.suppliers for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admin manages expenses" on public.expenses for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admin reads customer payments" on public.customer_payments for select to authenticated
  using ((select public.is_admin()));
create policy "Admin reads purchases" on public.purchases for select to authenticated
  using ((select public.is_admin()));
create policy "Admin reads purchase items" on public.purchase_items for select to authenticated
  using ((select public.is_admin()));
create policy "Admin reads supplier payments" on public.supplier_payments for select to authenticated
  using ((select public.is_admin()));

-- Receive goods: adds stock and updates the moving-average cost.
-- p_items: [{product_id, qty, unit_cost_paisa}]
create or replace function public.create_purchase(
  p_supplier_id uuid,
  p_items jsonb,
  p_discount_paisa bigint,
  p_paid_paisa bigint,
  p_payment_method public.payment_method,
  p_bill_no text,
  p_note text,
  p_idempotency_key uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_subtotal bigint;
  v_total bigint;
  r record;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN: admin only'; end if;

  select id into v_id from public.purchases where idempotency_key = p_idempotency_key;
  if found then return v_id; end if;

  perform 1 from public.suppliers where id = p_supplier_id and is_active;
  if not found then raise exception 'INVALID_INPUT: choose an active supplier'; end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) not between 1 and 200 then
    raise exception 'INVALID_INPUT: add between 1 and 200 items';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_items) as i(product_id uuid, qty integer, unit_cost_paisa bigint)
    where product_id is null or qty is null or qty not between 1 and 100000
       or unit_cost_paisa is null or unit_cost_paisa < 0
  ) then
    raise exception 'INVALID_INPUT: every item needs a quantity and a cost';
  end if;
  if (select count(*) <> count(distinct product_id)
      from jsonb_to_recordset(p_items) as i(product_id uuid)) then
    raise exception 'INVALID_INPUT: the same product is listed twice';
  end if;

  select sum(qty * unit_cost_paisa) into v_subtotal
  from jsonb_to_recordset(p_items) as i(qty bigint, unit_cost_paisa bigint);

  if coalesce(p_discount_paisa, -1) < 0 or p_discount_paisa > v_subtotal then
    raise exception 'INVALID_INPUT: discount must be between 0 and the subtotal';
  end if;
  v_total := v_subtotal - p_discount_paisa;
  if coalesce(p_paid_paisa, -1) < 0 or p_paid_paisa > v_total then
    raise exception 'INVALID_INPUT: amount paid must be between 0 and the total';
  end if;

  insert into public.purchases (
    supplier_id, bill_no, subtotal_paisa, discount_paisa, total_paisa, paid_paisa,
    payment_method, note, idempotency_key, created_by
  ) values (
    p_supplier_id, nullif(trim(p_bill_no), ''), v_subtotal, p_discount_paisa, v_total, p_paid_paisa,
    p_payment_method, nullif(trim(p_note), ''), p_idempotency_key, auth.uid()
  ) returning id into v_id;

  for r in
    select i.product_id, i.qty, i.unit_cost_paisa
    from jsonb_to_recordset(p_items) as i(product_id uuid, qty integer, unit_cost_paisa bigint)
    order by i.product_id -- fixed lock order prevents deadlocks
  loop
    update public.products p
    set cost_paisa = round(
          (greatest(p.stock_qty, 0)::numeric * p.cost_paisa + r.qty::numeric * r.unit_cost_paisa)
          / (greatest(p.stock_qty, 0) + r.qty)),
        stock_qty = p.stock_qty + r.qty,
        updated_at = now()
    where p.id = r.product_id;
    if not found then raise exception 'INVALID_INPUT: product not found'; end if;

    insert into public.purchase_items (purchase_id, product_id, product_name, qty, unit_cost_paisa)
    select v_id, p.id, p.name, r.qty, r.unit_cost_paisa from public.products p where p.id = r.product_id;

    insert into public.stock_movements (product_id, change_qty, reason, ref_purchase_id, created_by)
    values (r.product_id, r.qty, 'purchase', v_id, auth.uid());
  end loop;

  return v_id;
end;
$$;

-- Cancel a purchase: takes the goods back out of stock and reverses the average cost.
create or replace function public.cancel_purchase(p_purchase_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
  v_status public.purchase_status;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN: admin only'; end if;

  select status into v_status from public.purchases where id = p_purchase_id for update;
  if not found then raise exception 'INVALID_INPUT: purchase not found'; end if;
  if v_status = 'cancelled' then raise exception 'INVALID_INPUT: purchase is already cancelled'; end if;

  for r in
    select pi.product_id, pi.product_name, pi.qty, pi.unit_cost_paisa
    from public.purchase_items pi where pi.purchase_id = p_purchase_id order by pi.product_id
  loop
    update public.products p
    set cost_paisa = case when p.stock_qty > r.qty then
          greatest(0, round((p.stock_qty::numeric * p.cost_paisa - r.qty::numeric * r.unit_cost_paisa)
                            / (p.stock_qty - r.qty)))
          else p.cost_paisa end,
        stock_qty = p.stock_qty - r.qty,
        updated_at = now()
    where p.id = r.product_id and p.stock_qty >= r.qty;
    if not found then
      raise exception 'INSUFFICIENT_STOCK: some of "%" has already been sold', r.product_name;
    end if;

    insert into public.stock_movements (product_id, change_qty, reason, ref_purchase_id, created_by)
    values (r.product_id, -r.qty, 'purchase cancelled', p_purchase_id, auth.uid());
  end loop;

  update public.purchases set status = 'cancelled', cancelled_at = now() where id = p_purchase_id;
end;
$$;
