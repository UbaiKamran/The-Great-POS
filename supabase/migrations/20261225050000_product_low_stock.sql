-- Lets the product list filter on low stock; the API cannot compare two columns.
alter table public.products
  add column is_low boolean generated always as (stock_qty <= reorder_level) stored;
