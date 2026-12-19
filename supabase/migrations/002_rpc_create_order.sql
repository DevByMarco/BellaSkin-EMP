-- ============================================================================
-- BellaSkin — Migración 002: RPC Transaccional Atómica para Crear Pedidos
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
    raise exception 'Debes iniciar sesión para completar un pedido.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'El pedido debe incluir al menos un producto.';
  end if;

  if p_shipping_method not in ('standard', 'express', 'pickup') then
    raise exception 'Modalidad de envío inválida.';
  end if;

  if p_payment_method not in ('qr', 'bank', 'crypto') then
    raise exception 'Método de pago inválido.';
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
      raise exception 'Cantidad inválida en el carrito.';
    end if;

    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid
      and is_active = true
    for update;

    if not found then
      raise exception 'Uno de los productos ya no está disponible.';
    end if;

    if v_product.stock < v_qty then
      raise exception 'Stock insuficiente para "%": solo quedan % unidades.', v_product.name, v_product.stock;
    end if;

    v_subtotal := v_subtotal + round((v_product.price * v_qty)::numeric, 2);
  end loop;

  -- 2. Validar cupón (si se envió)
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

  -- 3. Calcular envío
  if p_shipping_method = 'pickup' then
    v_shipping_cost := 0;
    v_shipping_label := 'Retiro en tienda BellaSkin';
  elsif p_shipping_method = 'express' then
    v_shipping_cost := 6.50;
    v_shipping_label := 'Envío Express (Hoy 2-4 h)';
  else
    v_shipping_label := 'Envío estándar (24-48 h)';
    if (v_coupon_applied is not null and v_coupon.type = 'free_shipping')
       or v_subtotal >= v_free_threshold then
      v_shipping_cost := 0;
    else
      v_shipping_cost := 4.50;
    end if;
  end if;

  v_total := greatest(0, round((v_subtotal - v_discount + v_shipping_cost)::numeric, 2));
  v_order_code := 'BS-' || v_year || '-' || lpad((floor(random() * 9000 + 1000))::text, 4, '0');

  -- Garantizar código único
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

  -- 5. Insertar ítems y descontar stock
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
