-- Buy 2 Get 1 Free. Run BEFORE deploying the code that reads these columns.
alter table public.mb_products
  add column if not exists is_b2g1 boolean not null default false;

alter table public.mb_orders
  add column if not exists b2g1_discount numeric not null default 0;
