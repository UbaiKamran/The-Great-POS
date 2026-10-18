-- Phase 2B1: create_sale function, idempotency, lock down direct sale inserts
-- Date: 2026-10-19

-- ============================================================
-- TASK 1a: Drop cashier direct-write RLS policies
-- Cashiers must go through create_sale() only.
-- ============================================================

drop policy "Cashier can insert own sales"                   on public.sales;
drop policy "Cashier can insert sale_items for own sales"    on public.sale_items;
drop policy "Cashier can insert payments for own sales"      on public.payments;
drop policy "Cashier can insert stock movements"             on public.stock_movements;

-- ============================================================
-- TASK 1b: Add idempotency_key to sales
-- ============================================================

alter table public.sales
  add column if not exists idempotency_key uuid;

create unique index if not exists sales_idempotency_key_uidx
  on public.sales (idempotency_key)
  where idempotency_key is not null;

-- ============================================================
-- TASK 1c: create_sale() function
-- ============================================================

create or replace function public.create_sale(
  p_items             jsonb,
  p_payment_method    text,
  p_discount_paisa    bigint,
  p_idempotency_key   uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_id         uuid;
  v_caller_role       public.user_role;
  v_caller_active     boolean;

  v_item              jsonb;
  v_item_count        integer;
  v_product_id        uuid;
  v_qty               integer;

  -- merged items after dedup
  v_merged            jsonb := '{}';

  -- product row
  v_prod_name         text;
  v_prod_price        bigint;
  v_prod_stock        integer;
  v_prod_active       boolean;

  -- totals
  v_tax_rate_bps      integer;
  v_invoice_prefix    text;
  v_subtotal          bigint := 0;
  v_tax               bigint := 0;
  v_total             bigint;
  v_discount          bigint;
  v_invoice_no        text;
  v_sale_id           uuid;

  -- per-line accumulators
  v_line_subtotal     bigint;
  v_line_tax          bigint;

  -- idempotency
  v_existing_sale_id  uuid;
  v_existing_cashier  uuid;
  v_existing_invoice  text;
  v_existing_total    bigint;

  -- temp record for product lock pass
  v_pid_array         uuid[];
  v_pid               uuid;

  -- for loop over merged items
  v_key               text;
begin
  -- ── 1. Authenticate caller ────────────────────────────────
  v_caller_id := auth.uid();
  if v_caller_id is null then
    raise exception 'UNAUTHENTICATED: must be logged in to create a sale'
      using errcode = 'P0001';
  end if;

  select role, is_active
    into v_caller_role, v_caller_active
    from public.profiles
   where id = v_caller_id;

  if not found then
    raise exception 'FORBIDDEN: caller has no profile'
      using errcode = 'P0001';
  end if;

  if v_caller_active = false then
    raise exception 'FORBIDDEN: account is inactive'
      using errcode = 'P0001';
  end if;

  -- ── 2. Basic input validation ─────────────────────────────
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'INVALID_INPUT: p_items must be a non-empty array'
      using errcode = 'P0002';
  end if;

  if jsonb_array_length(p_items) > 100 then
    raise exception 'INVALID_INPUT: too many line items (max 100)'
      using errcode = 'P0002';
  end if;

  if p_payment_method is null or p_payment_method not in ('cash', 'card', 'online') then
    raise exception 'INVALID_INPUT: payment_method must be cash, card, or online'
      using errcode = 'P0002';
  end if;

  if p_discount_paisa is null or p_discount_paisa < 0 then
    raise exception 'INVALID_INPUT: discount_paisa must be >= 0'
      using errcode = 'P0002';
  end if;

  -- ── 3. Validate & merge items ─────────────────────────────
  v_item_count := jsonb_array_length(p_items);

  for i in 0 .. v_item_count - 1 loop
    v_item := p_items -> i;

    -- product_id
    if (v_item ->> 'product_id') is null then
      raise exception 'INVALID_INPUT: item % missing product_id', i
        using errcode = 'P0002';
    end if;

    begin
      v_product_id := (v_item ->> 'product_id')::uuid;
    exception when others then
      raise exception 'INVALID_INPUT: item % has invalid product_id', i
        using errcode = 'P0002';
    end;

    -- qty
    if (v_item ->> 'qty') is null then
      raise exception 'INVALID_INPUT: item % missing qty', i
        using errcode = 'P0002';
    end if;

    begin
      v_qty := (v_item ->> 'qty')::integer;
    exception when others then
      raise exception 'INVALID_INPUT: item % qty must be an integer', i
        using errcode = 'P0002';
    end;

    if v_qty < 1 or v_qty > 1000 then
      raise exception 'INVALID_INPUT: item % qty must be between 1 and 1000', i
        using errcode = 'P0002';
    end if;

    -- merge duplicates
    v_key := v_product_id::text;
    if v_merged ? v_key then
      v_merged := jsonb_set(
        v_merged,
        array[v_key],
        to_jsonb((v_merged ->> v_key)::integer + v_qty)
      );
    else
      v_merged := v_merged || jsonb_build_object(v_key, v_qty);
    end if;
  end loop;

  -- ── 4. Idempotency check ──────────────────────────────────
  if p_idempotency_key is not null then
    select id, cashier_id, invoice_no, total_paisa
      into v_existing_sale_id, v_existing_cashier, v_existing_invoice, v_existing_total
      from public.sales
     where idempotency_key = p_idempotency_key;

    if found then
      if v_existing_cashier <> v_caller_id then
        raise exception 'CONFLICT: idempotency key belongs to another user'
          using errcode = 'P0003';
      end if;
      -- same cashier — return existing result
      return jsonb_build_object(
        'sale_id',      v_existing_sale_id,
        'invoice_no',   v_existing_invoice,
        'total_paisa',  v_existing_total
      );
    end if;
  end if;

  -- ── 5. Load settings ──────────────────────────────────────
  select tax_rate_bps, invoice_prefix
    into v_tax_rate_bps, v_invoice_prefix
    from public.settings
   where id = 1;

  if not found then
    v_tax_rate_bps   := 0;
    v_invoice_prefix := 'INV-';
  end if;

  -- ── 6. Build sorted product-id array for lock ordering ───
  select array_agg(k::uuid order by k::uuid)
    into v_pid_array
    from jsonb_object_keys(v_merged) as t(k);

  -- ── 7. Lock product rows (ordered to prevent deadlocks) ──
  -- We also validate stock/active status here.
  -- We'll do this in a later loop; first just do the SELECT FOR UPDATE.
  perform p.id
    from public.products p
   where p.id = any(v_pid_array)
   order by p.id
   for update;

  -- ── 8. Compute totals & validate each product ─────────────
  for i in 1 .. array_length(v_pid_array, 1) loop
    v_pid := v_pid_array[i];
    v_qty := (v_merged ->> v_pid::text)::integer;

    select name, price_paisa, stock_qty, is_active
      into v_prod_name, v_prod_price, v_prod_stock, v_prod_active
      from public.products
     where id = v_pid;

    if not found then
      raise exception 'INVALID_INPUT: product % not found', v_pid
        using errcode = 'P0002';
    end if;

    if v_prod_active = false then
      raise exception 'INVALID_INPUT: product "%" is inactive', v_prod_name
        using errcode = 'P0002';
    end if;

    if v_prod_stock < v_qty then
      raise exception 'INSUFFICIENT_STOCK: product "%" has % in stock, requested %',
        v_prod_name, v_prod_stock, v_qty
        using errcode = 'P0004';
    end if;

    -- line subtotal (no tax yet)
    v_line_subtotal := v_prod_price * v_qty;
    v_subtotal      := v_subtotal + v_line_subtotal;

    -- line tax: round(line_subtotal * bps / 10000) — half-up via ROUND()
    v_line_tax      := round(v_line_subtotal::numeric * v_tax_rate_bps / 10000);
    v_tax           := v_tax + v_line_tax;
  end loop;

  -- ── 9. Discount validation ────────────────────────────────
  v_discount := p_discount_paisa;

  if v_discount > v_subtotal then
    raise exception 'INVALID_INPUT: discount (%) exceeds subtotal (%)',
      v_discount, v_subtotal
      using errcode = 'P0002';
  end if;

  if v_caller_role <> 'admin' then
    -- cashier max 10% of subtotal (round down)
    if v_discount > (v_subtotal / 10) then
      raise exception 'FORBIDDEN: cashier discount (%) exceeds 10%% of subtotal (%)',
        v_discount, v_subtotal / 10
        using errcode = 'P0005';
    end if;
  end if;

  -- ── 10. Final total ───────────────────────────────────────
  -- total = subtotal - discount + tax
  v_total := v_subtotal - v_discount + v_tax;

  -- ── 11. Invoice number ────────────────────────────────────
  v_invoice_no := v_invoice_prefix || nextval('public.invoice_seq')::text;

  -- ── 12. Insert sale ───────────────────────────────────────
  v_sale_id := gen_random_uuid();

  begin
    insert into public.sales (
      id, invoice_no, cashier_id,
      subtotal_paisa, discount_paisa, tax_paisa, total_paisa,
      status, idempotency_key
    ) values (
      v_sale_id, v_invoice_no, v_caller_id,
      v_subtotal, v_discount, v_tax, v_total,
      'completed', p_idempotency_key
    );
  exception
    when unique_violation then
      -- Race: another concurrent call with same key won; return that sale
      select id, invoice_no, total_paisa
        into v_existing_sale_id, v_existing_invoice, v_existing_total
        from public.sales
       where idempotency_key = p_idempotency_key
         and cashier_id = v_caller_id;

      if found then
        return jsonb_build_object(
          'sale_id',     v_existing_sale_id,
          'invoice_no',  v_existing_invoice,
          'total_paisa', v_existing_total
        );
      else
        raise exception 'CONFLICT: idempotency key belongs to another user'
          using errcode = 'P0003';
      end if;
  end;

  -- ── 13. Insert sale_items, stock_movements, decrement stock
  for i in 1 .. array_length(v_pid_array, 1) loop
    v_pid := v_pid_array[i];
    v_qty := (v_merged ->> v_pid::text)::integer;

    select name, price_paisa, stock_qty
      into v_prod_name, v_prod_price, v_prod_stock
      from public.products
     where id = v_pid;

    v_line_subtotal := v_prod_price * v_qty;
    v_line_tax      := round(v_line_subtotal::numeric * v_tax_rate_bps / 10000);

    insert into public.sale_items (
      sale_id, product_id, product_name,
      unit_price_paisa, tax_paisa, qty
    ) values (
      v_sale_id, v_pid, v_prod_name,
      v_prod_price, v_line_tax, v_qty
    );

    insert into public.stock_movements (
      product_id, change_qty, reason, ref_sale_id, created_by
    ) values (
      v_pid, -v_qty, 'sale', v_sale_id, v_caller_id
    );

    update public.products
       set stock_qty   = stock_qty - v_qty,
           updated_at  = now()
     where id = v_pid;
  end loop;

  -- ── 14. Insert payment ────────────────────────────────────
  insert into public.payments (sale_id, method, amount_paisa)
  values (v_sale_id, p_payment_method::public.payment_method, v_total);

  -- ── 15. Return result ─────────────────────────────────────
  return jsonb_build_object(
    'sale_id',     v_sale_id,
    'invoice_no',  v_invoice_no,
    'total_paisa', v_total
  );
end;
$$;

-- Revoke from public/anon, grant only to authenticated
revoke execute on function public.create_sale(jsonb, text, bigint, uuid) from public;
revoke execute on function public.create_sale(jsonb, text, bigint, uuid) from anon;
grant  execute on function public.create_sale(jsonb, text, bigint, uuid) to authenticated;
