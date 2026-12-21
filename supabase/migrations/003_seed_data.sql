-- ============================================================================
-- BellaSkin — Migración 003: Datos Iniciales (Catálogo, Cupones, Personal, Config)
-- Es idempotente: puede ejecutarse varias veces sin duplicar filas.
-- ============================================================================

-- 1. Catálogo base BellaSkin (6 productos)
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
    array['Aceite de Jojoba', 'Aceite de Coco', 'Manteca de Karité', 'Vitamina E', 'Recargable'],
    'Nuestro envase dual insignia con dos fórmulas complementarias: hidratación ligera para todo el rostro y nutrición intensa para pómulos.',
    array[
      'Cámara 1 (Cara): emulsión fluida de rápida absorción contra la tirantez diaria.',
      'Cámara 2 (Pómulos): bálsamo emoliente que sella la humedad y aporta luminosidad.',
      'Tarro exterior reutilizable + cápsula intercambiable eco-amigable (50 g totales).'
    ]
  ),
  (
    'recarga-dual-pod',
    'Cápsula Recargable 2 en 1 (Refill)',
    'recargas',
    'Cero Envases de Más',
    16.50,
    40,
    '/assets/images/prod-recarga-pod.png',
    array['Eco-Pod', 'Aceite de Jojoba', 'Karité', 'Vitamina E'],
    'Repuesto interior con las dos fórmulas originales BellaSkin. Conserva tu envase principal y ahorra hasta un 30% en cada compra.',
    array[
      'Reduce el uso de plástico en más de un 75% frente a un tarro convencional.',
      'Encaje hermético en segundos dentro de tu envase BellaSkin 2 en 1.',
      'Fórmula fresca con aceite de jojoba, aceite de coco, manteca de karité refinada y vitamina E.'
    ]
  ),
  (
    'balsamo-pomulos-coco',
    'Bálsamo Intensivo Pómulos Radiantes',
    'complementos',
    'Zona Pómulos',
    15.00,
    18,
    '/assets/images/prod-balsamo-pomulos.png',
    array['Aceite de Coco', 'Escudo Anti-Resequedad'],
    'Tratamiento concentrado para pómulos expuestos al viento, sol o aire acondicionado. Nutre y devuelve el brillo saludable.',
    array[
      'Textura sedosa no pegajosa ideal para pieles muy secas o descamadas.',
      'Refuerza la barrera lipídica natural en mejillas altas.',
      'Formato compacto de 25 g ideal para llevar en el bolso.'
    ]
  ),
  (
    'serum-vitamina-d',
    'Sérum Potenciador Vitamina E + Aceite de Jojoba',
    'complementos',
    'Alta Absorción',
    19.50,
    14,
    '/assets/images/prod-serum-vitd.png',
    array['Vitamina E', 'Aceite de Jojoba', 'Pre-Crema'],
    'Gotas iluminadoras de uso diario antes de tu crema BellaSkin 2 en 1 para multiplicar la retención de agua hasta por 24 horas.',
    array[
      'Aporta suavidad inmediata a pieles apagadas por deshidratación.',
      'Textura oleo-acuosa liviana sin sensación grasosa.',
      'Frasco gotero de vidrio ámbar reciclable (30 ml).'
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
    'Limpia impurezas y protector solar sin resecar ni alterar el pH natural del rostro antes de aplicar tus dos fórmulas.',
    array[
      'Base cremosa con aceite de coco prensado en frío que calma la tirantez.',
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
    array['2 en 1 + Sérum + Refill', 'Envío Gratis'],
    'Incluye la Crema Dual 2 en 1, una Cápsula Recargable adicional y el Sérum Vitamina E + Aceite de Jojoba. Todo lo que tu piel seca necesita.',
    array[
      'Hasta 4 meses de cuidado continuo para rostro y pómulos.',
      'Califica automáticamente para envío gratuito.',
      'Empaque de regalo listo para obsequiar.'
    ]
  )
on conflict (slug) do nothing;

-- 2. Cupones promocionales
insert into public.coupons (code, type, value, label, is_active)
values
  ('BELLA10', 'percent', 10, '10% de descuento', true),
  ('ENVIOGRATIS', 'free_shipping', 0, 'Envío estándar gratis', true),
  ('NAVIDAD15', 'percent', 15, '15% Especial Navidad', true)
on conflict (code) do nothing;

-- 3. Personal inicial (Deliverys + Equipo)
insert into public.staff (full_name, role, department, phone, email, status)
select v.full_name, v.role, v.department, v.phone, v.email, v.status
from (
  values
    ('Valeria Méndez', 'Delivery / Repartidor', 'Santa Cruz', '+591 710 24501', 'valeria.reparto@bellaskin.com', 'activo'),
    ('Carlos Saucedo', 'Repartidor Express', 'Santa Cruz', '+591 715 99320', 'carlos.delivery@bellaskin.com', 'activo'),
    ('Camila Rojas', 'Asesora de Ventas', 'Santa Cruz', '+591 720 88412', 'camila.ventas@bellaskin.com', 'activo'),
    ('Sofía Paredes', 'Formuladora / Laboratorio', 'Cochabamba', '+591 730 55109', 'sofia.lab@bellaskin.com', 'activo')
) as v(full_name, role, department, phone, email, status)
where not exists (
  select 1 from public.staff s where lower(s.email) = lower(v.email)
);

-- 4. Configuración de tienda
insert into public.store_settings (key, value)
values
  ('contact', '{"whatsappNumber":"59178063624","phoneDisplay":"+591 78063624","email":"bellaskin.bolivia@gmail.com","address":"Av. San Martín, zona Equipetrol, Santa Cruz de la Sierra, Bolivia.","schedule":"Lun a Sáb: 09:00 - 19:00"}'::jsonb),
  ('bank', '{"name":"Banco Nacional BellaSkin","holder":"BellaSkin Cosmética Natural S.R.L.","account":"1000-4589-2210-98"}'::jsonb),
  ('crypto', '{"ratesPerUsd":{"USDT":1.0,"USDC":1.0,"BTC":0.0000105,"ETH":0.00031},"wallets":{"USDT":"TBellaSkinDemoWalletTRC20x98A7F","USDC":"0xBe11aSk1nPolygonUSDC94A2","BTC":"bc1qbellaskindemowallet000btc89k","ETH":"0xBe11aSk1nDemoWalletERC2094A2"}}'::jsonb)
on conflict (key) do nothing;
