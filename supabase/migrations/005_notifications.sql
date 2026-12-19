-- ============================================================================
-- BellaSkin — Migración 005: Notificaciones en Tiempo Real (Cliente + Admin)
-- ============================================================================

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  audience text not null check (audience in ('cliente', 'admin')),
  kind text not null default 'info' check (kind in ('order', 'delivery', 'message', 'stock', 'info')),
  title text not null,
  body text not null,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_audience_created
  on public.notifications (user_id, audience, created_at desc);

grant select, update, delete on public.notifications to authenticated;
alter table public.notifications enable row level security;

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own"
  on public.notifications for delete
  to authenticated
  using (user_id = (select auth.uid()));

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

create or replace function public.notify_on_order_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, audience, kind, title, body, link)
  values (
    new.user_id,
    'cliente',
    'order',
    'Pedido ' || new.order_code || ' confirmado',
    'Recibimos tu pedido por Bs ' || to_char(new.total, 'FM999999990.00') || '. Te avisaremos cada avance.',
    '/mis-pedidos'
  );

  insert into public.notifications (user_id, audience, kind, title, body, link)
  select
    p.id,
    'admin',
    'order',
    'Nuevo pedido ' || new.order_code,
    new.customer_name || ' realizó una compra por Bs ' || to_char(new.total, 'FM999999990.00') || ' (' || new.department || ').',
    'orders'
  from public.profiles p
  where p.role = 'admin';

  return new;
end;
$$;

revoke all on function public.notify_on_order_created() from public, anon, authenticated;

drop trigger if exists trg_notify_order_created on public.orders;
create trigger trg_notify_order_created
  after insert on public.orders
  for each row execute function public.notify_on_order_created();

create or replace function public.notify_on_order_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
  v_body text;
begin
  if new.status is distinct from old.status then
    if new.status = 'preparando' then
      v_title := 'Tu pedido ' || new.order_code || ' está en preparación';
      v_body := 'Estamos alistando tus productos BellaSkin con mucho cuidado.';
    elsif new.status = 'en_camino' then
      v_title := '¡Tu pedido ' || new.order_code || ' va en camino!';
      v_body := coalesce(
        'Delivery asignado: ' || new.assigned_staff_name || coalesce(' (' || new.assigned_staff_phone || ')', ''),
        'Tu repartidor salió rumbo a ' || new.address || '.'
      );
    elsif new.status = 'entregado' then
      v_title := 'Pedido ' || new.order_code || ' entregado';
      v_body := '¡Gracias por elegir BellaSkin! Esperamos que disfrutes tus fórmulas 2 en 1.';
    elsif new.status = 'cancelado' then
      v_title := 'Pedido ' || new.order_code || ' cancelado';
      v_body := 'Tu pedido fue cancelado. Contáctanos por WhatsApp si necesitas ayuda.';
    else
      v_title := 'Actualización del pedido ' || new.order_code;
      v_body := 'El estado de tu pedido cambió a ' || new.status || '.';
    end if;

    insert into public.notifications (user_id, audience, kind, title, body, link)
    values (new.user_id, 'cliente', 'order', v_title, v_body, '/mis-pedidos');
  elsif new.assigned_staff_id is distinct from old.assigned_staff_id
    and new.assigned_staff_name is not null then
    insert into public.notifications (user_id, audience, kind, title, body, link)
    values (
      new.user_id,
      'cliente',
      'delivery',
      'Delivery asignado a ' || new.order_code,
      new.assigned_staff_name || coalesce(' (' || new.assigned_staff_phone || ')', '') || ' será quien entregue tu pedido.',
      '/mis-pedidos'
    );
  end if;

  return new;
end;
$$;

revoke all on function public.notify_on_order_updated() from public, anon, authenticated;

drop trigger if exists trg_notify_order_updated on public.orders;
create trigger trg_notify_order_updated
  after update on public.orders
  for each row execute function public.notify_on_order_updated();

create or replace function public.notify_on_contact_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, audience, kind, title, body, link)
  select
    p.id,
    'admin',
    'message',
    'Nuevo mensaje de ' || new.name,
    new.subject || ': ' || left(new.message, 90),
    'marketing'
  from public.profiles p
  where p.role = 'admin';

  return new;
end;
$$;

revoke all on function public.notify_on_contact_message() from public, anon, authenticated;

drop trigger if exists trg_notify_contact_message on public.contact_messages;
create trigger trg_notify_contact_message
  after insert on public.contact_messages
  for each row execute function public.notify_on_contact_message();

create or replace function public.notify_on_low_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.stock = 0 and old.stock > 0 then
    insert into public.notifications (user_id, audience, kind, title, body, link)
    select
      p.id,
      'admin',
      'stock',
      'Producto agotado',
      '"' || new.name || '" se quedó sin stock (0 unidades).',
      'inventory'
    from public.profiles p
    where p.role = 'admin';
  elsif new.stock <= 5 and old.stock > 5 then
    insert into public.notifications (user_id, audience, kind, title, body, link)
    select
      p.id,
      'admin',
      'stock',
      'Stock bajo en inventario',
      '"' || new.name || '" solo tiene ' || new.stock || ' unidades disponibles.',
      'inventory'
    from public.profiles p
    where p.role = 'admin';
  end if;

  return new;
end;
$$;

revoke all on function public.notify_on_low_stock() from public, anon, authenticated;

drop trigger if exists trg_notify_low_stock on public.products;
create trigger trg_notify_low_stock
  after update on public.products
  for each row execute function public.notify_on_low_stock();
