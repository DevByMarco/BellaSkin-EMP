-- ============================================================================
-- BellaSkin â€” MigraciÃ³n 001: Esquema, Ãndices, Triggers, RLS y Storage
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

-- Personal (Deliverys, Ventas, Laboratorio, AlmacÃ©n, Admin)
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

-- Detalle de Ã­tems del pedido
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

-- ConfiguraciÃ³n editable de la tienda (banco, cripto, WhatsApp, envÃ­os)
create table if not exists public.store_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. ÃNDICES DE RENDIMIENTO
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

-- Verificador seguro de rol admin en esquema privado (evita recursiÃ³n en RLS)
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

-- ActualizaciÃ³n automÃ¡tica de updated_at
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

-- Sincronizar snapshot de delivery (nombre y telÃ©fono) en orders al asignar staff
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

-- Crear perfil automÃ¡ticamente cuando se registra un usuario en auth.users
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

-- ORDERS (clientes solo ven los suyos; creaciÃ³n solo mediante RPC create_order_atomic)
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

-- CONTACT_MESSAGES (pÃºblico puede enviar; solo admin lee/actualiza/elimina)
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


-- ============================================================================
-- BellaSkin â€” MigraciÃ³n 002: RPC Transaccional AtÃ³mica para Crear Pedidos
-- Valida stock con bloqueo FOR UPDATE, calcula precios y cupones en servidor
-- y descuenta inventario sin riesgo de sobreventa.
-- ============================================================================

create or replace function public.create_order_atomic(
  p_items jsonb,
  p_customer_name text,
  p_tax_id text,
  p_customer_email text,
  p_customer_phone text,
  p_department text,
  p_address text,
  p_delivery_note text default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_shipping_method text default 'standard',
  p_payment_method text default 'qr',
  p_payment_label text default 'Pago por QR',
  p_payment_ref text default null,
  p_coupon_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_item jsonb;
  v_product record;
  v_qty integer;
  v_subtotal numeric(10, 2) := 0;
  v_discount numeric(10, 2) := 0;
  v_shipping_cost numeric(10, 2) := 0;
  v_shipping_label text;
  v_total numeric(10, 2) := 0;
  v_coupon record;
  v_coupon_applied text := null;
  v_free_threshold numeric(10, 2) := 35.00;
  v_order_id uuid;
  v_order_code text;
  v_year text := to_char(now(), 'YYYY');
  v_items_result jsonb := '[]'::jsonb;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Debes iniciar sesiÃ³n para completar un pedido.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'El pedido debe incluir al menos un producto.';
  end if;

  if p_shipping_method not in ('standard', 'express', 'pickup') then
    raise exception 'Modalidad de envÃ­o invÃ¡lida.';
  end if;

  if p_payment_method not in ('qr', 'bank', 'crypto') then
    raise exception 'MÃ©todo de pago invÃ¡lido.';
  end if;

  -- Asegurar que el perfil del usuario exista
  insert into public.profiles (id, full_name, email, department)
  values (v_user_id, trim(p_customer_name), lower(trim(p_customer_email)), trim(p_department))
  on conflict (id) do nothing;

  -- 1. Validar stock y calcular subtotal con bloqueo pesimista
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := coalesce((v_item ->> 'quantity')::integer, 0);
    if v_qty <= 0 then
      raise exception 'Cantidad invÃ¡lida en el carrito.';
    end if;

    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid
      and is_active = true
    for update;

    if not found then
      raise exception 'Uno de los productos ya no estÃ¡ disponible.';
    end if;

    if v_product.stock < v_qty then
      raise exception 'Stock insuficiente para "%": solo quedan % unidades.', v_product.name, v_product.stock;
    end if;

    v_subtotal := v_subtotal + round((v_product.price * v_qty)::numeric, 2);
  end loop;

  -- 2. Validar cupÃ³n (si se enviÃ³)
  if p_coupon_code is not null and trim(p_coupon_code) <> '' then
    select * into v_coupon
    from public.coupons
    where code = upper(trim(p_coupon_code))
      and is_active = true
      and (expires_at is null or expires_at > now())
      and (max_uses is null or used_count < max_uses)
    for update;

    if found then
      v_coupon_applied := v_coupon.code;
      if v_coupon.type = 'percent' then
        v_discount := round((v_subtotal * (v_coupon.value / 100.0))::numeric, 2);
      end if;

      update public.coupons
      set used_count = used_count + 1
      where code = v_coupon.code;
    end if;
  end if;

  -- 3. Calcular envÃ­o
  if p_shipping_method = 'pickup' then
    v_shipping_cost := 0;
    v_shipping_label := 'Retiro en tienda BellaSkin';
  elsif p_shipping_method = 'express' then
    v_shipping_cost := 6.50;
    v_shipping_label := 'EnvÃ­o Express (Hoy 2-4 h)';
  else
    v_shipping_label := 'EnvÃ­o estÃ¡ndar (24-48 h)';
    if (v_coupon_applied is not null and v_coupon.type = 'free_shipping')
       or v_subtotal >= v_free_threshold then
      v_shipping_cost := 0;
    else
      v_shipping_cost := 4.50;
    end if;
  end if;

  v_total := greatest(0, round((v_subtotal - v_discount + v_shipping_cost)::numeric, 2));
  v_order_code := 'BS-' || v_year || '-' || lpad((floor(random() * 9000 + 1000))::text, 4, '0');

  -- Garantizar cÃ³digo Ãºnico
  while exists (select 1 from public.orders where order_code = v_order_code) loop
    v_order_code := 'BS-' || v_year || '-' || lpad((floor(random() * 9000 + 1000))::text, 4, '0');
  end loop;

  -- 4. Insertar orden principal
  insert into public.orders (
    order_code, user_id, status,
    customer_name, tax_id, customer_email, customer_phone,
    department, address, delivery_note, lat, lng,
    shipping_method, shipping_label,
    payment_method, payment_label, payment_ref,
    coupon_code, subtotal, discount, shipping_cost, total
  )
  values (
    v_order_code, v_user_id, 'confirmado',
    trim(p_customer_name), trim(p_tax_id), lower(trim(p_customer_email)), trim(p_customer_phone),
    trim(p_department), trim(p_address), nullif(trim(coalesce(p_delivery_note, '')), ''), p_lat, p_lng,
    p_shipping_method, v_shipping_label,
    p_payment_method, p_payment_label, nullif(trim(coalesce(p_payment_ref, '')), ''),
    v_coupon_applied, v_subtotal, v_discount, v_shipping_cost, v_total
  )
  returning id into v_order_id;

  -- 5. Insertar Ã­tems y descontar stock
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item ->> 'quantity')::integer;

    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid;

    update public.products
    set stock = stock - v_qty
    where id = v_product.id;

    insert into public.order_items (
      order_id, product_id, product_slug, product_name, product_image,
      unit_price, quantity, line_total
    )
    values (
      v_order_id, v_product.id, v_product.slug, v_product.name, v_product.image_url,
      v_product.price, v_qty, round((v_product.price * v_qty)::numeric, 2)
    );

    v_items_result := v_items_result || jsonb_build_object(
      'product_id', v_product.id,
      'product_slug', v_product.slug,
      'product_name', v_product.name,
      'product_image', v_product.image_url,
      'unit_price', v_product.price,
      'quantity', v_qty,
      'line_total', round((v_product.price * v_qty)::numeric, 2)
    );
  end loop;

  return jsonb_build_object(
    'id', v_order_id,
    'order_code', v_order_code,
    'status', 'confirmado',
    'subtotal', v_subtotal,
    'discount', v_discount,
    'shipping_cost', v_shipping_cost,
    'shipping_label', v_shipping_label,
    'total', v_total,
    'coupon_code', v_coupon_applied,
    'created_at', now(),
    'items', v_items_result
  );
end;
$$;

revoke all on function public.create_order_atomic(
  jsonb, text, text, text, text, text, text, text, double precision, double precision,
  text, text, text, text, text
) from public, anon;

grant execute on function public.create_order_atomic(
  jsonb, text, text, text, text, text, text, text, double precision, double precision,
  text, text, text, text, text
) to authenticated;


-- ============================================================================
-- BellaSkin â€” MigraciÃ³n 003: Datos Iniciales (CatÃ¡logo, Cupones, Personal, Config)
-- Es idempotente: puede ejecutarse varias veces sin duplicar filas.
-- ============================================================================

-- 1. CatÃ¡logo base BellaSkin (6 productos)
insert into public.products (slug, name, category, badge, price, stock, image_url, tags, short_desc, benefits)
values
  (
    'crema-2en1-estrella',
    'Crema Dual Anti-Resequedad 2 en 1',
    'estrella',
    'Producto Estrella',
    24.00,
    25,
    '/assets/images/prod-duo-estrella.png',
    array['Aceite de Jojoba', 'Aceite de Coco', 'Manteca de KaritÃ©', 'Vitamina E', 'Recargable'],
    'Nuestro envase dual insignia con dos fÃ³rmulas complementarias: hidrataciÃ³n ligera para todo el rostro y nutriciÃ³n intensa para pÃ³mulos.',
    array[
      'CÃ¡mara 1 (Cara): emulsiÃ³n fluida de rÃ¡pida absorciÃ³n contra la tirantez diaria.',
      'CÃ¡mara 2 (PÃ³mulos): bÃ¡lsamo emoliente que sella la humedad y aporta luminosidad.',
      'Tarro exterior reutilizable + cÃ¡psula intercambiable eco-amigable (50 g totales).'
    ]
  ),
  (
    'recarga-dual-pod',
    'CÃ¡psula Recargable 2 en 1 (Refill)',
    'recargas',
    'Cero Envases de MÃ¡s',
    16.50,
    40,
    '/assets/images/prod-recarga-pod.png',
    array['Eco-Pod', 'Aceite de Jojoba', 'KaritÃ©', 'Vitamina E'],
    'Repuesto interior con las dos fÃ³rmulas originales BellaSkin. Conserva tu envase principal y ahorra hasta un 30% en cada compra.',
    array[
      'Reduce el uso de plÃ¡stico en mÃ¡s de un 75% frente a un tarro convencional.',
      'Encaje hermÃ©tico en segundos dentro de tu envase BellaSkin 2 en 1.',
      'FÃ³rmula fresca con aceite de jojoba, aceite de coco, manteca de karitÃ© refinada y vitamina E.'
    ]
  ),
  (
    'balsamo-pomulos-coco',
    'BÃ¡lsamo Intensivo PÃ³mulos Radiantes',
    'complementos',
    'Zona PÃ³mulos',
    15.00,
    18,
    '/assets/images/prod-balsamo-pomulos.png',
    array['Aceite de Coco', 'Escudo Anti-Resequedad'],
    'Tratamiento concentrado para pÃ³mulos expuestos al viento, sol o aire acondicionado. Nutre y devuelve el brillo saludable.',
    array[
      'Textura sedosa no pegajosa ideal para pieles muy secas o descamadas.',
      'Refuerza la barrera lipÃ­dica natural en mejillas altas.',
      'Formato compacto de 25 g ideal para llevar en el bolso.'
    ]
  ),
  (
    'serum-vitamina-d',
    'SÃ©rum Potenciador Vitamina E + Aceite de Jojoba',
    'complementos',
    'Alta AbsorciÃ³n',
    19.50,
    14,
    '/assets/images/prod-serum-vitd.png',
    array['Vitamina E', 'Aceite de Jojoba', 'Pre-Crema'],
    'Gotas iluminadoras de uso diario antes de tu crema BellaSkin 2 en 1 para multiplicar la retenciÃ³n de agua hasta por 24 horas.',
    array[
      'Aporta suavidad inmediata a pieles apagadas por deshidrataciÃ³n.',
      'Textura oleo-acuosa liviana sin sensaciÃ³n grasosa.',
      'Frasco gotero de vidrio Ã¡mbar reciclable (30 ml).'
    ]
  ),
  (
    'limpiador-cremoso-coco',
    'Leche Limpiadora Suave de Coco',
    'complementos',
    'Paso 1 Rutina',
    14.00,
    22,
    '/assets/images/prod-limpiador-coco.png',
    array['Aceite de Coco', 'Sin Sulfatos', 'Piel Seca'],
    'Limpia impurezas y protector solar sin resecar ni alterar el pH natural del rostro antes de aplicar tus dos fÃ³rmulas.',
    array[
      'Base cremosa con aceite de coco prensado en frÃ­o que calma la tirantez.',
      'Libre de alcoholes secantes y sulfatos agresivos.',
      'Envase dosificador de 150 ml.'
    ]
  ),
  (
    'kit-ritual-completo',
    'Kit Ritual Completo BellaSkin + Refill',
    'estrella',
    'Ahorro Pack',
    49.00,
    10,
    '/assets/images/prod-kit-ritual.png',
    array['2 en 1 + SÃ©rum + Refill', 'EnvÃ­o Gratis'],
    'Incluye la Crema Dual 2 en 1, una CÃ¡psula Recargable adicional y el SÃ©rum Vitamina E + Aceite de Jojoba. Todo lo que tu piel seca necesita.',
    array[
      'Hasta 4 meses de cuidado continuo para rostro y pÃ³mulos.',
      'Califica automÃ¡ticamente para envÃ­o gratuito.',
      'Empaque de regalo listo para obsequiar.'
    ]
  )
on conflict (slug) do nothing;

-- 2. Cupones promocionales
insert into public.coupons (code, type, value, label, is_active)
values
  ('BELLA10', 'percent', 10, '10% de descuento', true),
  ('ENVIOGRATIS', 'free_shipping', 0, 'EnvÃ­o estÃ¡ndar gratis', true),
  ('NAVIDAD15', 'percent', 15, '15% Especial Navidad', true)
on conflict (code) do nothing;

-- 3. Personal inicial (Deliverys + Equipo)
insert into public.staff (full_name, role, department, phone, email, status)
select v.full_name, v.role, v.department, v.phone, v.email, v.status
from (
  values
    ('Valeria MÃ©ndez', 'Delivery / Repartidor', 'Santa Cruz', '+591 710 24501', 'valeria.reparto@bellaskin.com', 'activo'),
    ('Carlos Saucedo', 'Repartidor Express', 'Santa Cruz', '+591 715 99320', 'carlos.delivery@bellaskin.com', 'activo'),
    ('Camila Rojas', 'Asesora de Ventas', 'Santa Cruz', '+591 720 88412', 'camila.ventas@bellaskin.com', 'activo'),
    ('SofÃ­a Paredes', 'Formuladora / Laboratorio', 'Cochabamba', '+591 730 55109', 'sofia.lab@bellaskin.com', 'activo')
) as v(full_name, role, department, phone, email, status)
where not exists (
  select 1 from public.staff s where lower(s.email) = lower(v.email)
);

-- 4. ConfiguraciÃ³n de tienda
insert into public.store_settings (key, value)
values
  ('contact', '{"whatsappNumber":"59178063624","phoneDisplay":"+591 78063624","email":"bellaskin.bolivia@gmail.com","address":"Av. San MartÃ­n, zona Equipetrol, Santa Cruz de la Sierra, Bolivia.","schedule":"Lun a SÃ¡b: 09:00 - 19:00"}'::jsonb),
  ('bank', '{"name":"Banco Nacional BellaSkin","holder":"BellaSkin CosmÃ©tica Natural S.R.L.","account":"1000-4589-2210-98"}'::jsonb),
  ('crypto', '{"ratesPerUsd":{"USDT":1.0,"USDC":1.0,"BTC":0.0000105,"ETH":0.00031},"wallets":{"USDT":"TBellaSkinDemoWalletTRC20x98A7F","USDC":"0xBe11aSk1nPolygonUSDC94A2","BTC":"bc1qbellaskindemowallet000btc89k","ETH":"0xBe11aSk1nDemoWalletERC2094A2"}}'::jsonb)
on conflict (key) do nothing;


-- ============================================================================
-- BellaSkin â€” MigraciÃ³n 004: Endurecimiento de Seguridad y OptimizaciÃ³n RLS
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


-- ============================================================================
-- BellaSkin â€” MigraciÃ³n 005: Notificaciones en Tiempo Real (Cliente + Admin)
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
    new.customer_name || ' realizÃ³ una compra por Bs ' || to_char(new.total, 'FM999999990.00') || ' (' || new.department || ').',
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
      v_title := 'Tu pedido ' || new.order_code || ' estÃ¡ en preparaciÃ³n';
      v_body := 'Estamos alistando tus productos BellaSkin con mucho cuidado.';
    elsif new.status = 'en_camino' then
      v_title := 'Â¡Tu pedido ' || new.order_code || ' va en camino!';
      v_body := coalesce(
        'Delivery asignado: ' || new.assigned_staff_name || coalesce(' (' || new.assigned_staff_phone || ')', ''),
        'Tu repartidor saliÃ³ rumbo a ' || new.address || '.'
      );
    elsif new.status = 'entregado' then
      v_title := 'Pedido ' || new.order_code || ' entregado';
      v_body := 'Â¡Gracias por elegir BellaSkin! Esperamos que disfrutes tus fÃ³rmulas 2 en 1.';
    elsif new.status = 'cancelado' then
      v_title := 'Pedido ' || new.order_code || ' cancelado';
      v_body := 'Tu pedido fue cancelado. ContÃ¡ctanos por WhatsApp si necesitas ayuda.';
    else
      v_title := 'ActualizaciÃ³n del pedido ' || new.order_code;
      v_body := 'El estado de tu pedido cambiÃ³ a ' || new.status || '.';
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
      new.assigned_staff_name || coalesce(' (' || new.assigned_staff_phone || ')', '') || ' serÃ¡ quien entregue tu pedido.',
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
      '"' || new.name || '" se quedÃ³ sin stock (0 unidades).',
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

