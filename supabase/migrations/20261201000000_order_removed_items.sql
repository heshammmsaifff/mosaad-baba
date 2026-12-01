-- Items staff removed from an order after it was placed, with who and when.
-- Kept so the order's history (and the money taken off it) stays traceable.
alter table public.mb_orders
  add column if not exists removed_items jsonb not null default '[]'::jsonb;
