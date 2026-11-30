-- Guest orders (user_id null) were readable by anyone holding the public key,
-- exposing names, phones and addresses. Customers now read only their own
-- orders; guests track orders through mb_track_order (order number + phone).
drop policy if exists "Allow users to read their own orders" on public.mb_orders;
create policy "Allow users to read their own orders"
  on public.mb_orders
  for select
  using (auth.uid() is not null and auth.uid() = user_id);
