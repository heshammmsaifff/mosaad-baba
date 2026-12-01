-- Bosta shipping: the customer's district (picked at checkout) and the
-- shipment Bosta created for the order, with its latest state.
alter table public.mb_orders
  add column if not exists governorate_key text,
  add column if not exists district_id text,
  add column if not exists district_name text,
  add column if not exists bosta_delivery_id text,
  add column if not exists bosta_tracking text,
  add column if not exists bosta_state int,
  add column if not exists bosta_exception text,
  add column if not exists bosta_updated_at timestamptz;

create unique index if not exists mb_orders_bosta_delivery_idx
  on public.mb_orders (bosta_delivery_id) where bosta_delivery_id is not null;
