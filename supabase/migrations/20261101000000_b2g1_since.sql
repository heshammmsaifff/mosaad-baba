-- When the Buy 2 Get 1 offer was switched on; orders the home page section.
alter table public.mb_products
  add column if not exists b2g1_since timestamptz;

update public.mb_products
  set b2g1_since = now()
  where is_b2g1 and b2g1_since is null;

create index if not exists mb_products_b2g1_since_idx
  on public.mb_products (b2g1_since desc)
  where is_b2g1;
