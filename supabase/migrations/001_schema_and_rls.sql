-- ============================================================================
-- BellaSkin — Migración 001: Esquema, Índices, Triggers, RLS y Storage
-- Ejecutar en Supabase SQL Editor (en orden 001 -> 002 -> 003)
-- ============================================================================

create extension if not exists pgcrypto;

-- Esquema privado no expuesto por PostgREST para helpers SECURITY DEFINER
create schema if not exists private;

-- ============================================================================
-- 1. TABLAS PRINCIPALES
-- ============================================================================

-- Perfiles de usuario (1:1 con auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null,
  department text not null default 'Santa Cruz',
  phone text default '',
  tax_id text default '',
  role text not null default 'cliente' check (role in ('cliente', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Productos / Inventario
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null check (category in ('estrella', 'recargas', 'complementos')),
  badge text not null default 'BellaSkin',
  price numeric(10, 2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text not null,
  tags text[] not null default '{}',
  short_desc text not null,
  benefits text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Cupones promocionales
create table if not exists public.coupons (
  code text primary key,
  type text not null check (type in ('percent', 'free_shipping')),
  value numeric(10, 2) not null default 0 check (value >= 0),
  label text not null,
  is_active boolean not null default true,
  expires_at timestamptz,
  max_uses integer,
  used_count integer not null default 0 check (used_count >= 0),
  created_at timestamptz not null default now()
);

-- Personal (Deliverys, Ventas, Laboratorio, Almacén, Admin)
create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  role text not null,
  department text not null default 'Santa Cruz',
  phone text not null,
  email text not null,
  status text not null default 'activo' check (status in ('activo', 'inactivo')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Pedidos
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid not null references public.profiles (id) on delete restrict,
  assigned_staff_id uuid references public.staff (id) on delete set null,
  assigned_staff_name text,
  assigned_staff_phone text,
  status text not null default 'confirmado'
    check (status in ('confirmado', 'preparando', 'en_camino', 'entregado', 'cancelado')),
  customer_name text not null,
  tax_id text not null,
  customer_email text not null,
  customer_phone text not null,
  department text not null,
  address text not null,
  delivery_note text,
  lat double precision,
  lng double precision,
  shipping_method text not null check (shipping_method in ('standard', 'express', 'pickup')),
  shipping_label text not null,
  payment_method text not null check (payment_method in ('qr', 'bank', 'crypto')),
  payment_label text not null,
  payment_ref text,
  coupon_code text references public.coupons (code) on delete set null,
  subtotal numeric(10, 2) not null check (subtotal >= 0),
  discount numeric(10, 2) not null default 0 check (discount >= 0),
  shipping_cost numeric(10, 2) not null default 0 check (shipping_cost >= 0),
  total numeric(10, 2) not null check (total >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Detalle de ítems del pedido
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_slug text,
  product_name text not null,
  product_image text not null,
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  line_total numeric(10, 2) not null check (line_total >= 0)
);

-- Mensajes del formulario de Contacto
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null default 'Consulta general',
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Configuración editable de la tienda (banco, cripto, WhatsApp, envíos)
create table if not exists public.store_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. ÍNDICES DE RENDIMIENTO
-- ============================================================================

create index if not exists idx_products_category_active
  on public.products (category) where is_active = true;

create index if not exists idx_orders_user_created
  on public.orders (user_id, created_at desc);

create index if not exists idx_orders_status_created
  on public.orders (status, created_at desc);

create index if not exists idx_orders_assigned_staff
  on public.orders (assigned_staff_id) where assigned_staff_id is not null;

create index if not exists idx_order_items_order_id
  on public.order_items (order_id);

create index if not exists idx_order_items_product_id
  on public.order_items (product_id);

create index if not exists idx_contact_messages_unread
  on public.contact_messages (is_read, created_at desc);

-- ============================================================================
-- 3. FUNCIONES AUXILIARES Y TRIGGERS
-- ============================================================================

-- Verificador seguro de rol admin en esquema privado (evita recursión en RLS)
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  );
$$;

grant usage on schema private to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;

-- Actualización automática de updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_staff_updated_at on public.staff;
create trigger trg_staff_updated_at
  before update on public.staff
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- Evitar auto-escalamiento de rol por clientes en profiles
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    if current_user in ('authenticated', 'anon') and not private.is_admin() then
      raise exception 'No tienes permisos para modificar el rol de usuario.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_protect_role on public.profiles;
create trigger trg_profiles_protect_role
  before update on public.profiles
  for each row execute function public.prevent_role_self_escalation();

-- Sincronizar snapshot de delivery (nombre y teléfono) en orders al asignar staff
create or replace function public.sync_order_staff_snapshot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_staff record;
begin
  if new.assigned_staff_id is null then
    new.assigned_staff_name := null;
    new.assigned_staff_phone := null;
  elsif tg_op = 'INSERT' or new.assigned_staff_id is distinct from old.assigned_staff_id then
    select full_name, phone into v_staff
    from public.staff
    where id = new.assigned_staff_id;

    new.assigned_staff_name := v_staff.full_name;
    new.assigned_staff_phone := v_staff.phone;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_orders_sync_staff on public.orders;
create trigger trg_orders_sync_staff
  before insert or update on public.orders
  for each row execute function public.sync_order_staff_snapshot();

-- Crear perfil automáticamente cuando se registra un usuario en auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_dept text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'cliente@bellaskin.com'), '@', 1)
  );
  v_dept := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'department'), ''),
    'Santa Cruz'
  );

  insert into public.profiles (id, full_name, email, department, role)
  values (new.id, v_name, coalesce(new.email, ''), v_dept, 'cliente')
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 4. PERMISOS DATA API + ROW LEVEL SECURITY (RLS)
-- ============================================================================

grant select on public.products, public.coupons, public.store_settings to anon, authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.orders, public.order_items to authenticated;
grant all on public.products, public.coupons, public.staff, public.orders,
             public.order_items, public.contact_messages, public.store_settings to authenticated;

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.coupons enable row level security;
alter table public.staff enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.contact_messages enable row level security;
alter table public.store_settings enable row level security;

-- PROFILES
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or private.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id or private.is_admin())
  with check ((select auth.uid()) = id or private.is_admin());

-- PRODUCTS
drop policy if exists "products_select_public" on public.products;
create policy "products_select_public"
  on public.products for select
  to anon, authenticated
  using (is_active = true or private.is_admin());

drop policy if exists "products_admin_insert" on public.products;
create policy "products_admin_insert"
  on public.products for insert
  to authenticated
  with check (private.is_admin());

drop policy if exists "products_admin_update" on public.products;
create policy "products_admin_update"
  on public.products for update
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "products_admin_delete" on public.products;
create policy "products_admin_delete"
  on public.products for delete
  to authenticated
  using (private.is_admin());

-- COUPONS
drop policy if exists "coupons_select_active_or_admin" on public.coupons;
create policy "coupons_select_active_or_admin"
  on public.coupons for select
  to anon, authenticated
  using (is_active = true or private.is_admin());

drop policy if exists "coupons_admin_write" on public.coupons;
create policy "coupons_admin_write"
  on public.coupons for all
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- STAFF (solo administradores)
drop policy if exists "staff_admin_all" on public.staff;
create policy "staff_admin_all"
  on public.staff for all
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- ORDERS (clientes solo ven los suyos; creación solo mediante RPC create_order_atomic)
drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin"
  on public.orders for select
  to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update"
  on public.orders for update
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "orders_admin_delete" on public.orders;
create policy "orders_admin_delete"
  on public.orders for delete
  to authenticated
  using (private.is_admin());

-- ORDER_ITEMS
drop policy if exists "order_items_select_own_or_admin" on public.order_items;
create policy "order_items_select_own_or_admin"
  on public.order_items for select
  to authenticated
  using (
    private.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.user_id = (select auth.uid())
    )
  );

drop policy if exists "order_items_admin_delete" on public.order_items;
create policy "order_items_admin_delete"
  on public.order_items for delete
  to authenticated
  using (private.is_admin());

-- CONTACT_MESSAGES (público puede enviar; solo admin lee/actualiza/elimina)
drop policy if exists "contact_messages_public_insert" on public.contact_messages;
create policy "contact_messages_public_insert"
  on public.contact_messages for insert
  to anon, authenticated
  with check (true);

drop policy if exists "contact_messages_admin_manage" on public.contact_messages;
create policy "contact_messages_admin_manage"
  on public.contact_messages for all
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- STORE_SETTINGS
drop policy if exists "store_settings_public_select" on public.store_settings;
create policy "store_settings_public_select"
  on public.store_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "store_settings_admin_write" on public.store_settings;
create policy "store_settings_admin_write"
  on public.store_settings for all
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- ============================================================================
-- 5. SUPABASE REALTIME & STORAGE BUCKET
-- ============================================================================

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'products'
  ) then
    alter publication supabase_realtime add table public.products;
  end if;
end $$;

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "product_images_public_select" on storage.objects;
create policy "product_images_public_select"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and private.is_admin());

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and private.is_admin())
  with check (bucket_id = 'product-images' and private.is_admin());

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and private.is_admin());
