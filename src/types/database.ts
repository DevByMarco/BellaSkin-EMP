export type UserRole = 'cliente' | 'admin';
export type ProductCategory = 'estrella' | 'recargas' | 'complementos';
export type OrderStatus = 'confirmado' | 'preparando' | 'en_camino' | 'entregado' | 'cancelado';
export type ShippingMethod = 'standard' | 'express' | 'pickup';
export type PaymentMethod = 'qr' | 'bank' | 'crypto';
export type CouponType = 'percent' | 'free_shipping';
export type StaffStatus = 'activo' | 'inactivo';
export type ThemeMode = 'original' | 'christmas';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  department: string;
  phone?: string;
  tax_id?: string;
  role: UserRole;
  created_at?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  badge: string;
  price: number;
  stock: number;
  image_url: string;
  tags: string[];
  short_desc: string;
  benefits: string[];
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Coupon {
  code: string;
  type: CouponType;
  value: number;
  label: string;
  is_active: boolean;
  expires_at?: string | null;
  max_uses?: number | null;
  used_count?: number;
}

export interface StaffMember {
  id: string;
  full_name: string;
  role: string;
  department: string;
  phone: string;
  email: string;
  status: StaffStatus;
  created_at?: string;
}

export interface OrderItem {
  id?: string;
  order_id?: string;
  product_id: string | null;
  product_slug?: string | null;
  product_name: string;
  product_image: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Order {
  id: string;
  order_code: string;
  user_id: string;
  assigned_staff_id?: string | null;
  assigned_staff_name?: string | null;
  assigned_staff_phone?: string | null;
  status: OrderStatus;
  customer_name: string;
  tax_id: string;
  customer_email: string;
  customer_phone: string;
  department: string;
  address: string;
  delivery_note?: string | null;
  lat?: number | null;
  lng?: number | null;
  shipping_method: ShippingMethod;
  shipping_label: string;
  payment_method: PaymentMethod;
  payment_label: string;
  payment_ref?: string | null;
  coupon_code?: string | null;
  subtotal: number;
  discount: number;
  shipping_cost: number;
  total: number;
  created_at: string;
  items: OrderItem[];
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export type NotificationAudience = 'cliente' | 'admin';
export type NotificationKind = 'order' | 'delivery' | 'message' | 'stock' | 'info';

export interface AppNotification {
  id: string;
  user_id: string;
  audience: NotificationAudience;
  kind: NotificationKind;
  title: string;
  body: string;
  link?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface CartEntry {
  productId: string;
  slug: string;
  qty: number;
  selected: boolean;
}
