-- Roles can only be assigned by the server, never by the person signing up.
-- raw_user_meta_data is user-controlled; raw_app_meta_data is not.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text := new.raw_app_meta_data ->> 'role';
begin
  insert into public.profiles (id, full_name, role, is_active)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1), 'Staff'),
    case when v_role = 'admin' then 'admin' else 'cashier' end::public.user_role,
    -- Accounts not created by an admin stay locked until an admin enables them.
    coalesce(v_role in ('admin', 'cashier'), false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select is_active from public.profiles where id = auth.uid()), false);
$$;

-- Deactivated accounts lose access immediately, not just in the UI.
drop policy "Authenticated users can read settings" on public.settings;
create policy "Active staff can read settings" on public.settings
  for select to authenticated using ((select public.is_staff()));

drop policy "Cashier can read active categories" on public.categories;
create policy "Active staff can read active categories" on public.categories
  for select to authenticated using (is_active and (select public.is_staff()));

drop policy "Cashier can read own sales" on public.sales;
create policy "Cashier can read own sales" on public.sales
  for select to authenticated using (cashier_id = auth.uid() and (select public.is_staff()));

-- Cashiers read products through pos_catalog(), which leaves out cost prices.
drop policy "Cashier can read active products" on public.products;

alter table public.products
  add column reorder_level integer not null default 5 check (reorder_level >= 0);

create or replace function public.pos_catalog()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN: active staff only';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id, 'name', p.name, 'sku', p.sku, 'barcode', p.barcode,
      'price_paisa', p.price_paisa, 'stock_qty', p.stock_qty,
      'reorder_level', p.reorder_level, 'category_id', p.category_id,
      'category_name', c.name
    ) order by p.name)
    from public.products p
    left join public.categories c on c.id = p.category_id and c.is_active
    where p.is_active
  ), '[]'::jsonb);
end;
$$;
