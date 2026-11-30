-- Employees manage orders: see all of them and change their status.
-- mb_is_staff() only covers admins (and backs many other tables), so the
-- employee rights are granted here, on orders alone. No delete.
drop policy if exists "Employees read orders" on public.mb_orders;
create policy "Employees read orders"
  on public.mb_orders
  for select
  using (public.mb_is_employee());

drop policy if exists "Employees update orders" on public.mb_orders;
create policy "Employees update orders"
  on public.mb_orders
  for update
  using (public.mb_is_employee())
  with check (public.mb_is_employee());
