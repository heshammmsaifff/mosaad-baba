-- Two markets in one site: Egypt (EGP) and Saudi Arabia (SAR).
-- Everything that already exists belongs to Egypt.

do $$
declare t text;
begin
  foreach t in array array[
    'mb_products', 'mb_categories', 'mb_sub_categories', 'mb_hero_slides',
    'mb_headers', 'mb_coupons', 'mb_orders', 'mb_profiles'
  ] loop
    execute format(
      'alter table public.%I add column if not exists market text not null default %L',
      t, 'eg');
    execute format(
      'alter table public.%I drop constraint if exists %I', t, t || '_market_check');
    execute format(
      'alter table public.%I add constraint %I check (market in (%L, %L))',
      t, t || '_market_check', 'eg', 'sa');
    execute format(
      'create index if not exists %I on public.%I (market)', t || '_market_idx', t);
  end loop;
end $$;

-- Slugs and coupon codes only need to be unique inside a market.
alter table public.mb_products drop constraint if exists mb_products_slug_key;
alter table public.mb_products
  add constraint mb_products_market_slug_key unique (market, slug);

alter table public.mb_categories drop constraint if exists mb_categories_slug_key;
alter table public.mb_categories
  add constraint mb_categories_market_slug_key unique (market, slug);

alter table public.mb_sub_categories drop constraint if exists mb_sub_categories_slug_key;
alter table public.mb_sub_categories
  add constraint mb_sub_categories_market_slug_key unique (market, slug);

alter table public.mb_coupons drop constraint if exists mb_coupons_code_key;
alter table public.mb_coupons
  add constraint mb_coupons_market_code_key unique (market, code);

-- Coupons are checked against the order's market.
drop function if exists public.mb_verify_coupon(text);
create or replace function public.mb_verify_coupon(p_code text, p_market text default 'eg')
returns json
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_coupon record;
begin
  select * into v_coupon from mb_coupons
  where upper(code) = upper(p_code) and market = p_market and is_active = true;

  if not found then
    return json_build_object('valid', false, 'error', 'not_found');
  end if;

  if v_coupon.expiration_date is not null and v_coupon.expiration_date < now() then
    return json_build_object('valid', false, 'error', 'expired');
  end if;

  if v_coupon.max_usages is not null and v_coupon.used_count >= v_coupon.max_usages then
    return json_build_object('valid', false, 'error', 'max_usages_reached');
  end if;

  return json_build_object(
    'valid', true,
    'code', v_coupon.code,
    'discount_type', v_coupon.discount_type,
    'discount_value', v_coupon.discount_value
  );
end;
$function$;
grant execute on function public.mb_verify_coupon(text, text) to anon, authenticated;

create or replace function public.mb_on_order_placed()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if new.coupon_code is not null then
    update mb_coupons
    set used_count = used_count + 1
    where upper(code) = upper(new.coupon_code) and market = new.market;
  end if;
  return new;
end;
$function$;

-- Seller sales: variant lines store "<uuid>__<variant>" (the old cast failed
-- for any seller with such a line), and free Buy-2-Get-1 pieces earn nothing.
create or replace function public.mb_seller_sales()
returns table(order_number bigint, created_at timestamptz, status text, items jsonb, seller_total numeric)
language sql
stable
security definer
set search_path to 'public'
as $function$
  select
    o.order_number,
    o.created_at,
    o.status,
    jsonb_agg(it.value) as items,
    sum(
      coalesce((it.value->>'price')::numeric, 0)
      * greatest(
          coalesce((it.value->>'quantity')::numeric, 1)
          - coalesce((it.value->>'free_qty')::numeric, 0),
          0)
    ) as seller_total
  from public.mb_orders o
  cross join lateral jsonb_array_elements(o.items) as it(value)
  join public.mb_products p
    on p.id::text = split_part(coalesce(it.value->>'product_id', ''), '__', 1)
  where p.seller_id = auth.uid()
  group by o.id, o.order_number, o.created_at, o.status
  order by o.created_at desc;
$function$;

-- A seller signing up on the Saudi site belongs to the Saudi market.
create or replace function public.mb_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  begin
    insert into public.mb_profiles (id, full_name, phone, city, role, seller_status, market)
    values (
      new.id,
      coalesce(
        new.raw_user_meta_data->>'full_name',
        new.raw_user_meta_data->>'name'
      ),
      new.raw_user_meta_data->>'phone',
      new.raw_user_meta_data->>'city',
      case when new.raw_user_meta_data->>'wants_seller' = 'true'
           then 'seller'::public.mb_user_role else 'user'::public.mb_user_role end,
      case when new.raw_user_meta_data->>'wants_seller' = 'true'
           then 'pending' else null end,
      case when new.raw_user_meta_data->>'market' = 'sa' then 'sa' else 'eg' end
    )
    on conflict (id) do nothing;
  exception when others then
    null; -- never abort auth signup
  end;
  return new;
end;
$function$;

notify pgrst, 'reload schema';
