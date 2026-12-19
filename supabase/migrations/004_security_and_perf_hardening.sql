-- ============================================================================
-- BellaSkin — Migración 004: Endurecimiento de Seguridad y Optimización RLS
-- ============================================================================

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.prevent_role_self_escalation() from public, anon, authenticated;
revoke all on function public.sync_order_staff_snapshot() from public, anon, authenticated;

create index if not exists idx_orders_coupon_code
  on public.orders (coupon_code) where coupon_code is not null;

drop policy if exists "coupons_admin_write" on public.coupons;
create policy "coupons_admin_insert" on public.coupons for insert to authenticated
  with check (private.is_admin());
create policy "coupons_admin_update" on public.coupons for update to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy "coupons_admin_delete" on public.coupons for delete to authenticated
  using (private.is_admin());

drop policy if exists "contact_messages_admin_manage" on public.contact_messages;
create policy "contact_messages_admin_select" on public.contact_messages for select to authenticated
  using (private.is_admin());
create policy "contact_messages_admin_update" on public.contact_messages for update to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy "contact_messages_admin_delete" on public.contact_messages for delete to authenticated
  using (private.is_admin());

drop policy if exists "store_settings_admin_write" on public.store_settings;
create policy "store_settings_admin_insert" on public.store_settings for insert to authenticated
  with check (private.is_admin());
create policy "store_settings_admin_update" on public.store_settings for update to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy "store_settings_admin_delete" on public.store_settings for delete to authenticated
  using (private.is_admin());
