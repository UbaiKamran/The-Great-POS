-- Explicit API permissions. RLS decides which rows; these decide which operations.
-- Nobody can delete through the API, and money or stock only moves through functions.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant usage on schema public to authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select on public.profiles, public.settings, public.categories, public.products, public.sales,
  public.payments, public.stock_movements, public.customers, public.suppliers, public.expenses,
  public.customer_payments, public.supplier_payments, public.purchases, public.purchase_items,
  public.customer_balances, public.supplier_balances to authenticated;

-- Everything except cost_paisa, which cashiers must not see.
grant select (id, sale_id, product_id, product_name, unit_price_paisa, tax_paisa, qty, created_at)
  on public.sale_items to authenticated;

grant insert, update on public.settings, public.categories, public.customers,
  public.suppliers, public.expenses to authenticated;

-- No stock_qty here: stock changes go through adjust_stock, sales and purchases.
grant insert (name, sku, barcode, price_paisa, cost_paisa, category_id, is_active, reorder_level),
  update (name, sku, barcode, price_paisa, cost_paisa, category_id, is_active, reorder_level, updated_at)
  on public.products to authenticated;

grant execute on function
  public.is_admin(), public.is_staff(), public.pos_catalog(), public.pk_day_start(date),
  public.adjust_stock(uuid, integer, text),
  public.create_sale(jsonb, text, bigint, uuid, uuid, bigint),
  public.reverse_sale(uuid, text, text),
  public.create_purchase(uuid, jsonb, bigint, bigint, public.payment_method, text, text, uuid),
  public.cancel_purchase(uuid),
  public.record_party_payment(text, uuid, bigint, public.payment_method, text),
  public.report_summary(date, date), public.report_series(date, date, text),
  public.report_breakdown(date, date), public.shop_position(),
  public.list_sales(date, date, text, text, uuid, text, integer, integer),
  public.party_ledger(text, uuid), public.sale_cost(uuid)
  to authenticated;
