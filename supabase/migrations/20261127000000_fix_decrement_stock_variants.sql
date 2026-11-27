-- Variant lines store product_id as "<uuid>__<variant>". The old version cast
-- that straight to uuid, the cast threw, and the catch-all handler skipped the
-- whole order — so no item in an order containing a variant lost stock.
-- Now: strip the variant suffix, and skip only a line whose id is still invalid.
create or replace function public.mb_decrement_stock()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  it jsonb;
  base_id text;
begin
  for it in select value from jsonb_array_elements(new.items) loop
    base_id := split_part(coalesce(it->>'product_id', ''), '__', 1);
    if base_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      continue;
    end if;
    update public.mb_products
      set stock = greatest(0, stock - coalesce((it->>'quantity')::int, 0))
      where id = base_id::uuid;
  end loop;
  return new;
exception when others then
  -- Never block an order over stock bookkeeping.
  return new;
end;
$function$;
