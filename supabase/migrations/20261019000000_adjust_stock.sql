-- Migration: Admin stock adjustment function

create or replace function public.adjust_stock(
  product_id uuid,
  change_qty integer,
  reason text
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_stock integer;
  v_new_stock integer;
begin
  -- Enforce admin-only access
  if not public.is_admin() then
    raise exception 'Forbidden: Admin access required';
  end if;

  if reason is null or trim(reason) = '' then
    raise exception 'Reason is required for stock adjustment';
  end if;

  -- Lock product row for update
  select p.stock_qty into v_current_stock
  from public.products p
  where p.id = adjust_stock.product_id
  for update;

  if not found then
    raise exception 'Product not found';
  end if;

  v_new_stock := v_current_stock + adjust_stock.change_qty;

  if v_new_stock < 0 then
    raise exception 'Insufficient stock: stock quantity cannot drop below zero';
  end if;

  -- Update product stock
  update public.products p
  set stock_qty = v_new_stock,
      updated_at = now()
  where p.id = adjust_stock.product_id;

  -- Insert stock movement record
  insert into public.stock_movements (
    product_id,
    change_qty,
    reason,
    created_by
  ) values (
    adjust_stock.product_id,
    adjust_stock.change_qty,
    trim(adjust_stock.reason),
    auth.uid()
  );

  return v_new_stock;
end;
$$;

grant execute on function public.adjust_stock(uuid, integer, text) to authenticated;
