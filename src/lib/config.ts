import type { Coupon, OrderStatus, Product, ShippingMethod, StaffMember } from '@/types/database';

export const STORE_CONFIG = {
  brandName: 'BellaSkin',
  currencySymbol: 'Bs ',
  freeShippingThreshold: 35.0,
  shippingOptions: {
    standard: { label: 'Envío estándar (24–48 h)', cost: 4.5 },
    express: { label: 'Envío Express (Hoy 2–4 h)', cost: 6.5 },
    pickup: { label: 'Retiro en tienda BellaSkin', cost: 0 },
  } as Record<ShippingMethod, { label: string; cost: number }>,
  whatsappNumber: '59178063624',
  phoneDisplay: '+591 78063624',
  email: 'bellaskin.bolivia@gmail.com',
  address: 'Av. San Martín, zona Equipetrol, Santa Cruz de la Sierra, Bolivia.',
  schedule: 'Lun a Sáb: 09:00 - 19:00',
  bank: {
    name: 'Banco Nacional BellaSkin',
    holder: 'BellaSkin Cosmética Natural S.R.L.',
    account: '1000-4589-2210-98',
  },
  crypto: {
    bobPerUsd: 6.96,
    ratesPerUsd: {
      USDT: 1.0,
      USDC: 1.0,
      BTC: 0.0000105,
      ETH: 0.00031,
    } as Record<string, number>,
    wallets: {
      USDT: 'TBellaSkinDemoWalletTRC20x98A7F',
      USDC: '0xBe11aSk1nPolygonUSDC94A2',
      BTC: 'bc1qbellaskindemowallet000btc89k',
      ETH: '0xBe11aSk1nDemoWalletERC2094A2',
    } as Record<string, string>,
  },
};

export const BOLIVIA_DEPARTMENTS = [
  'Santa Cruz',
  'La Paz',
  'Cochabamba',
  'Chuquisaca',
  'Tarija',
  'Oruro',
  'Potosí',
  'Beni',
  'Pando',
] as const;

export const BOLIVIA_DEPT_COORDS: Record<string, { lat: number; lng: number }> = {
  'santa cruz': { lat: -17.783327, lng: -63.18214 },
  'la paz': { lat: -16.489689, lng: -68.119293 },
  cochabamba: { lat: -17.413977, lng: -66.165322 },
  chuquisaca: { lat: -19.019585, lng: -65.261963 },
  tarija: { lat: -21.53549, lng: -64.72956 },
  oruro: { lat: -17.9647, lng: -67.106 },
  potosi: { lat: -19.572281, lng: -65.755006 },
  'potosí': { lat: -19.572281, lng: -65.755006 },
  beni: { lat: -14.833333, lng: -64.9 },
  pando: { lat: -11.02671, lng: -68.76918 },
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { step: number; label: string; icon: string; next: OrderStatus | null }
> = {
  confirmado: { step: 1, label: 'Confirmado', icon: 'bi-bag-check-fill', next: 'preparando' },
  preparando: { step: 2, label: 'Preparando', icon: 'bi-box-seam-fill', next: 'en_camino' },
  en_camino: { step: 3, label: 'En camino', icon: 'bi-truck', next: 'entregado' },
  entregado: { step: 4, label: 'Entregado', icon: 'bi-house-heart-fill', next: null },
  cancelado: { step: 0, label: 'Cancelado', icon: 'bi-x-circle-fill', next: null },
};

export const STUDIO_IMAGE_OPTIONS = [
  { value: '/assets/images/prod-duo-estrella.png', label: 'Tarro Dual 2 en 1' },
  { value: '/assets/images/prod-recarga-pod.png', label: 'Cápsula Recargable' },
  { value: '/assets/images/prod-balsamo-pomulos.png', label: 'Bálsamo Pómulos' },
  { value: '/assets/images/prod-serum-vitd.png', label: 'Sérum Vitamina E + Jojoba' },
  { value: '/assets/images/prod-limpiador-coco.png', label: 'Limpiador de Coco' },
  { value: '/assets/images/prod-kit-ritual.png', label: 'Kit Ritual Completo' },
];

export const STAFF_ROLES = [
  'Delivery / Repartidor',
  'Repartidor Express',
  'Asesora de Ventas',
  'Formuladora / Laboratorio',
  'Encargado de Almacén',
  'Administrador',
] as const;

export const DEFAULT_PRODUCTS_SEED: Product[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    slug: 'crema-2en1-estrella',
    name: 'Crema Dual Anti-Resequedad 2 en 1',
    category: 'estrella',
    badge: 'Producto Estrella',
    price: 24.0,
    stock: 25,
    image_url: '/assets/images/prod-duo-estrella.png',
    tags: ['Aceite de Jojoba', 'Aceite de Coco', 'Manteca de Karité', 'Vitamina E', 'Recargable'],
    short_desc:
      'Nuestro envase dual insignia con dos fórmulas complementarias: hidratación ligera para todo el rostro y nutrición intensa para pómulos.',
    benefits: [
      'Cámara 1 (Cara): emulsión fluida de rápida absorción contra la tirantez diaria.',
      'Cámara 2 (Pómulos): bálsamo emoliente que sella la humedad y aporta luminosidad.',
      'Tarro exterior reutilizable + cápsula intercambiable eco-amigable (50 g totales).',
    ],
    is_active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    slug: 'recarga-dual-pod',
    name: 'Cápsula Recargable 2 en 1 (Refill)',
    category: 'recargas',
    badge: 'Cero Envases de Más',
    price: 16.5,
    stock: 40,
    image_url: '/assets/images/prod-recarga-pod.png',
    tags: ['Eco-Pod', 'Aceite de Jojoba', 'Karité', 'Vitamina E'],
    short_desc:
      'Repuesto interior con las dos fórmulas originales BellaSkin. Conserva tu envase principal y ahorra hasta un 30% en cada compra.',
    benefits: [
      'Reduce el uso de plástico en más de un 75% frente a un tarro convencional.',
      'Encaje hermético en segundos dentro de tu envase BellaSkin 2 en 1.',
      'Fórmula fresca con aceite de jojoba, aceite de coco, manteca de karité refinada y vitamina E.',
    ],
    is_active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    slug: 'balsamo-pomulos-coco',
    name: 'Bálsamo Intensivo Pómulos Radiantes',
    category: 'complementos',
    badge: 'Zona Pómulos',
    price: 15.0,
    stock: 18,
    image_url: '/assets/images/prod-balsamo-pomulos.png',
    tags: ['Aceite de Coco', 'Escudo Anti-Resequedad'],
    short_desc:
      'Tratamiento concentrado para pómulos expuestos al viento, sol o aire acondicionado. Nutre y devuelve el brillo saludable.',
    benefits: [
      'Textura sedosa no pegajosa ideal para pieles muy secas o descamadas.',
      'Refuerza la barrera lipídica natural en mejillas altas.',
      'Formato compacto de 25 g ideal para llevar en el bolso.',
    ],
    is_active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    slug: 'serum-vitamina-d',
    name: 'Sérum Potenciador Vitamina E + Aceite de Jojoba',
    category: 'complementos',
    badge: 'Alta Absorción',
    price: 19.5,
    stock: 14,
    image_url: '/assets/images/prod-serum-vitd.png',
    tags: ['Vitamina E', 'Aceite de Jojoba', 'Pre-Crema'],
    short_desc:
      'Gotas iluminadoras de uso diario antes de tu crema BellaSkin 2 en 1 para multiplicar la retención de agua hasta por 24 horas.',
    benefits: [
      'Aporta suavidad inmediata a pieles apagadas por deshidratación.',
      'Textura oleo-acuosa liviana sin sensación grasosa.',
      'Frasco gotero de vidrio ámbar reciclable (30 ml).',
    ],
    is_active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    slug: 'limpiador-cremoso-coco',
    name: 'Leche Limpiadora Suave de Coco',
    category: 'complementos',
    badge: 'Paso 1 Rutina',
    price: 14.0,
    stock: 22,
    image_url: '/assets/images/prod-limpiador-coco.png',
    tags: ['Aceite de Coco', 'Sin Sulfatos', 'Piel Seca'],
    short_desc:
      'Limpia impurezas y protector solar sin resecar ni alterar el pH natural del rostro antes de aplicar tus dos fórmulas.',
    benefits: [
      'Base cremosa con aceite de coco prensado en frío que calma la tirantez.',
      'Libre de alcoholes secantes y sulfatos agresivos.',
      'Envase dosificador de 150 ml.',
    ],
    is_active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111106',
    slug: 'kit-ritual-completo',
    name: 'Kit Ritual Completo BellaSkin + Refill',
    category: 'estrella',
    badge: 'Ahorro Pack',
    price: 49.0,
    stock: 10,
    image_url: '/assets/images/prod-kit-ritual.png',
    tags: ['2 en 1 + Sérum + Refill', 'Envío Gratis'],
    short_desc:
      'Incluye la Crema Dual 2 en 1, una Cápsula Recargable adicional y el Sérum Vitamina E + Aceite de Jojoba. Todo lo que tu piel seca necesita.',
    benefits: [
      'Hasta 4 meses de cuidado continuo para rostro y pómulos.',
      'Califica automáticamente para envío gratuito.',
      'Empaque de regalo listo para obsequiar.',
    ],
    is_active: true,
  },
];

export const DEFAULT_COUPONS_SEED: Coupon[] = [
  { code: 'BELLA10', type: 'percent', value: 10, label: '10% de descuento', is_active: true },
  { code: 'ENVIOGRATIS', type: 'free_shipping', value: 0, label: 'Envío estándar gratis', is_active: true },
  { code: 'NAVIDAD15', type: 'percent', value: 15, label: '15% Especial Navidad', is_active: true },
];

export const DEFAULT_STAFF_SEED: StaffMember[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    full_name: 'Valeria Méndez',
    role: 'Delivery / Repartidor',
    department: 'Santa Cruz',
    phone: '+591 710 24501',
    email: 'valeria.reparto@bellaskin.com',
    status: 'activo',
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    full_name: 'Carlos Saucedo',
    role: 'Repartidor Express',
    department: 'Santa Cruz',
    phone: '+591 715 99320',
    email: 'carlos.delivery@bellaskin.com',
    status: 'activo',
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    full_name: 'Camila Rojas',
    role: 'Asesora de Ventas',
    department: 'Santa Cruz',
    phone: '+591 720 88412',
    email: 'camila.ventas@bellaskin.com',
    status: 'activo',
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    full_name: 'Sofía Paredes',
    role: 'Formuladora / Laboratorio',
    department: 'Cochabamba',
    phone: '+591 730 55109',
    email: 'sofia.lab@bellaskin.com',
    status: 'activo',
  },
];

export function isDeliveryStaff(member: Pick<StaffMember, 'role'>): boolean {
  const role = member.role.toLowerCase();
  return role.includes('delivery') || role.includes('repartidor');
}
