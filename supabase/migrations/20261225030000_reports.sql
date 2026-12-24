-- Reporting functions. All dates are Asia/Karachi calendar days.
-- Each checks the caller once, then aggregates in the database.

create function public.pk_day_start(p_day date)
returns timestamptz language sql immutable set search_path = public
as $$ select p_day::timestamp at time zone 'Asia/Karachi' $$;

create function public.report_summary(p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  v_start timestamptz := public.pk_day_start(p_from);
  v_end timestamptz := public.pk_day_start(p_to + 1);
  v jsonb;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN: admin only'; end if;
  select jsonb_build_object(
    'orders', count(*),
    'gross_paisa', coalesce(sum(subtotal_paisa), 0),
    'discount_paisa', coalesce(sum(discount_paisa), 0),
    'tax_paisa', coalesce(sum(tax_paisa), 0),
    'sales_paisa', coalesce(sum(total_paisa), 0),
    'credit_paisa', coalesce(sum(total_paisa - paid_paisa), 0)
  ) into v
  from public.sales where status = 'completed' and created_at >= v_start and created_at < v_end;

  return v
    || (select jsonb_build_object('cogs_paisa', coalesce(sum(i.cost_paisa * i.qty), 0),
                                  'items', coalesce(sum(i.qty), 0))
        from public.sale_items i join public.sales s on s.id = i.sale_id
        where s.status = 'completed' and s.created_at >= v_start and s.created_at < v_end)
    || (select jsonb_build_object('expenses_paisa', coalesce(sum(amount_paisa), 0))
        from public.expenses where is_active and spent_on between p_from and p_to)
    || (select jsonb_build_object('purchases_paisa', coalesce(sum(total_paisa), 0))
        from public.purchases where status = 'received' and created_at >= v_start and created_at < v_end)
    || (select jsonb_build_object('returns_paisa', coalesce(sum(total_paisa), 0), 'returns', count(*))
        from public.sales where status <> 'completed' and created_at >= v_start and created_at < v_end);
end;
$$;

create function public.report_series(p_from date, p_to date, p_bucket text)
returns table (bucket timestamp, orders integer, sales_paisa bigint, profit_paisa bigint, purchases_paisa bigint)
language plpgsql stable security definer set search_path = public
as $$
declare
  v_start timestamptz := public.pk_day_start(p_from);
  v_end timestamptz := public.pk_day_start(p_to + 1);
begin
  if not public.is_admin() then raise exception 'FORBIDDEN: admin only'; end if;
  if p_bucket not in ('hour', 'day', 'month', 'year') then raise exception 'INVALID_INPUT: bad bucket'; end if;
  return query
  with buckets as (
    select generate_series(date_trunc(p_bucket, p_from::timestamp),
                           (p_to + 1)::timestamp - interval '1 second',
                           ('1 ' || p_bucket)::interval) as b
  ), costs as (
    select i.sale_id, sum(i.cost_paisa * i.qty) as cost
    from public.sale_items i join public.sales s on s.id = i.sale_id
    where s.created_at >= v_start and s.created_at < v_end group by 1
  ), sold as (
    select date_trunc(p_bucket, s.created_at at time zone 'Asia/Karachi') as b, count(*) as n,
           sum(s.total_paisa) as total,
           sum(s.subtotal_paisa - s.discount_paisa - coalesce(c.cost, 0)) as profit
    from public.sales s left join costs c on c.sale_id = s.id
    where s.status = 'completed' and s.created_at >= v_start and s.created_at < v_end group by 1
  ), bought as (
    select date_trunc(p_bucket, created_at at time zone 'Asia/Karachi') as b, sum(total_paisa) as total
    from public.purchases
    where status = 'received' and created_at >= v_start and created_at < v_end group by 1
  )
  select k.b, coalesce(s.n, 0)::integer, coalesce(s.total, 0)::bigint,
         coalesce(s.profit, 0)::bigint, coalesce(p.total, 0)::bigint
  from buckets k left join sold s on s.b = k.b left join bought p on p.b = k.b
  order by k.b;
end;
$$;

-- Item revenue here is price x qty, before bill discounts and tax.
create function public.report_breakdown(p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  v_start timestamptz := public.pk_day_start(p_from);
  v_end timestamptz := public.pk_day_start(p_to + 1);
begin
  if not public.is_admin() then raise exception 'FORBIDDEN: admin only'; end if;
  return (
    with s as materialized (
      select * from public.sales
      where status = 'completed' and created_at >= v_start and created_at < v_end
    ), i as materialized (
      select it.product_id, it.product_name, it.qty,
             it.unit_price_paisa * it.qty as revenue, it.cost_paisa * it.qty as cost
      from public.sale_items it join s on s.id = it.sale_id
    )
    select jsonb_build_object(
      'products', (select coalesce(jsonb_agg(t), '[]') from (
        select max(product_name) as name, sum(qty) as qty, sum(revenue) as sales_paisa,
               sum(revenue - cost) as profit_paisa
        from i group by coalesce(product_id::text, product_name) order by 3 desc limit 10) t),
      'categories', (select coalesce(jsonb_agg(t), '[]') from (
        select coalesce(c.name, 'Uncategorised') as name, sum(i.qty) as qty, sum(i.revenue) as sales_paisa,
               sum(i.revenue - i.cost) as profit_paisa
        from i left join public.products p on p.id = i.product_id
        left join public.categories c on c.id = p.category_id group by 1 order by 3 desc) t),
      'cashiers', (select coalesce(jsonb_agg(t), '[]') from (
        select pr.full_name as name, count(*) as qty, sum(s.total_paisa) as sales_paisa
        from s join public.profiles pr on pr.id = s.cashier_id group by pr.id, 1 order by 3 desc) t),
      'payments', (select coalesce(jsonb_agg(t), '[]') from (
        select name, count(*) as qty, sum(amount) as sales_paisa from (
          select payment_method::text as name, paid_paisa as amount from s where paid_paisa > 0
          union all select 'credit', total_paisa - paid_paisa from s where total_paisa > paid_paisa
        ) x group by 1 order by 3 desc) t)
    )
  );
end;
$$;

create function public.shop_position()
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN: admin only'; end if;
  return (select jsonb_build_object(
      'stock_cost_paisa', coalesce(sum(cost_paisa * greatest(stock_qty, 0)), 0),
      'low_count', count(*) filter (where stock_qty <= reorder_level),
      'product_count', count(*))
      from public.products where is_active)
    || jsonb_build_object(
      'receivable_paisa', (select coalesce(sum(balance_paisa), 0) from public.customer_balances where balance_paisa > 0),
      'payable_paisa', (select coalesce(sum(balance_paisa), 0) from public.supplier_balances where balance_paisa > 0),
      'low_stock', (select coalesce(jsonb_agg(t), '[]') from (
        select id, name, stock_qty, reorder_level from public.products
        where is_active and stock_qty <= reorder_level order by stock_qty, name limit 6) t));
end;
$$;

-- Sales history. Cashiers only ever see their own sales.
create function public.list_sales(
  p_from date default null, p_to date default null, p_status text default null,
  p_method text default null, p_cashier uuid default null, p_search text default null,
  p_limit integer default 25, p_offset integer default 0
)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  v_search text := '%' || replace(replace(replace(trim(coalesce(p_search, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  if not public.is_staff() then raise exception 'FORBIDDEN: active staff only'; end if;
  if not public.is_admin() then p_cashier := auth.uid(); end if;
  return (
    with f as materialized (
      select s.id, s.invoice_no, s.created_at, s.status, s.payment_method, s.subtotal_paisa,
             s.discount_paisa, s.tax_paisa, s.total_paisa, s.paid_paisa,
             c.name as customer_name, p.full_name as cashier_name
      from public.sales s
      join public.profiles p on p.id = s.cashier_id
      left join public.customers c on c.id = s.customer_id
      where (p_from is null or s.created_at >= public.pk_day_start(p_from))
        and (p_to is null or s.created_at < public.pk_day_start(p_to + 1))
        and (p_status is null or s.status::text = p_status)
        and (p_method is null
             or (p_method = 'credit' and s.paid_paisa < s.total_paisa)
             or s.payment_method::text = p_method)
        and (p_cashier is null or s.cashier_id = p_cashier)
        and (v_search = '%%' or s.invoice_no ilike v_search or c.name ilike v_search or c.phone ilike v_search)
    )
    select jsonb_build_object(
      'count', count(*),
      'completed_count', count(*) filter (where status = 'completed'),
      'total_paisa', coalesce(sum(total_paisa) filter (where status = 'completed'), 0),
      'credit_paisa', coalesce(sum(total_paisa - paid_paisa) filter (where status = 'completed'), 0),
      'rows', (select coalesce(jsonb_agg(t), '[]') from (
        select * from f order by created_at desc, invoice_no desc
        limit least(greatest(p_limit, 1), 10000) offset greatest(p_offset, 0)) t)
    ) from f
  );
end;
$$;

-- Running account for one customer or supplier, oldest first.
-- A positive balance is money still owed on the account.
create function public.party_ledger(p_party text, p_party_id uuid)
returns table (at timestamptz, kind text, ref text, ref_id uuid, added_paisa bigint, paid_paisa bigint, balance_paisa bigint)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN: admin only'; end if;
  return query
  with e as (
    select s.created_at as at, 'sale' as kind, s.invoice_no as ref, s.id as ref_id,
           s.total_paisa as added, s.paid_paisa as paid
    from public.sales s where p_party = 'customer' and s.customer_id = p_party_id and s.status = 'completed'
    union all
    select c.created_at, 'payment', coalesce(c.note, initcap(c.method::text)), null, 0, c.amount_paisa
    from public.customer_payments c where p_party = 'customer' and c.customer_id = p_party_id
    union all
    select u.created_at, 'purchase', u.purchase_no, u.id, u.total_paisa, u.paid_paisa
    from public.purchases u where p_party = 'supplier' and u.supplier_id = p_party_id and u.status = 'received'
    union all
    select v.created_at, 'payment', coalesce(v.note, initcap(v.method::text)), null, 0, v.amount_paisa
    from public.supplier_payments v where p_party = 'supplier' and v.supplier_id = p_party_id
  )
  select e.at, e.kind, e.ref, e.ref_id, e.added::bigint, e.paid::bigint,
         (sum(e.added - e.paid) over (order by e.at, e.ref rows unbounded preceding))::bigint
  from e order by e.at, e.ref;
end;
$$;

create function public.sale_cost(p_sale_id uuid)
returns bigint
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN: admin only'; end if;
  return (select coalesce(sum(cost_paisa * qty), 0) from public.sale_items where sale_id = p_sale_id);
end;
$$;
