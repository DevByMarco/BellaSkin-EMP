-- ============================================================================
-- BellaSkin — Migración 006: Actualizar ingredientes activos de productos
-- Aceite de jojoba, aceite de coco, manteca de karité refinada y vitamina E
-- ============================================================================

update public.products
set
  tags = array['Aceite de Jojoba', 'Aceite de Coco', 'Manteca de Karité', 'Vitamina E', 'Recargable']
where slug = 'crema-2en1-estrella';

update public.products
set
  tags = array['Eco-Pod', 'Aceite de Jojoba', 'Karité', 'Vitamina E'],
  benefits = array[
    'Reduce el uso de plástico en más de un 75% frente a un tarro convencional.',
    'Encaje hermético en segundos dentro de tu envase BellaSkin 2 en 1.',
    'Fórmula fresca con aceite de jojoba, aceite de coco, manteca de karité refinada y vitamina E.'
  ]
where slug = 'recarga-dual-pod';

update public.products
set
  name = 'Sérum Potenciador Vitamina E + Aceite de Jojoba',
  tags = array['Vitamina E', 'Aceite de Jojoba', 'Pre-Crema']
where slug = 'serum-vitamina-d';

update public.products
set
  short_desc = 'Incluye la Crema Dual 2 en 1, una Cápsula Recargable adicional y el Sérum Vitamina E + Aceite de Jojoba. Todo lo que tu piel seca necesita.'
where slug = 'kit-ritual-completo';
