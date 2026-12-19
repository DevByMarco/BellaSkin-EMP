import {
  DEFAULT_COUPONS_SEED,
  DEFAULT_PRODUCTS_SEED,
  DEFAULT_STAFF_SEED,
} from '@/lib/config';
import type { ContactMessage, Coupon, Order, Product, StaffMember } from '@/types/database';

const KEYS = {
  products: 'bellaskin_react_demo_products_v1',
  orders: 'bellaskin_react_demo_orders_v1',
  staff: 'bellaskin_react_demo_staff_v1',
  coupons: 'bellaskin_react_demo_coupons_v1',
  messages: 'bellaskin_react_demo_messages_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Modo privado estricto
  }
}

export const demoDb = {
  getProducts: (): Product[] => {
    const list = readJson<Product[] | null>(KEYS.products, null);
    if (!list || list.length === 0) {
      const fresh = DEFAULT_PRODUCTS_SEED.map((p) => ({ ...p }));
      writeJson(KEYS.products, fresh);
      return fresh;
    }
    return list;
  },
  saveProducts: (products: Product[]) => writeJson(KEYS.products, products),

  getOrders: (): Order[] => readJson<Order[]>(KEYS.orders, []),
  saveOrders: (orders: Order[]) => writeJson(KEYS.orders, orders),

  getStaff: (): StaffMember[] => {
    const list = readJson<StaffMember[] | null>(KEYS.staff, null);
    if (!list) {
      const fresh = DEFAULT_STAFF_SEED.map((s) => ({ ...s }));
      writeJson(KEYS.staff, fresh);
      return fresh;
    }
    return list;
  },
  saveStaff: (staff: StaffMember[]) => writeJson(KEYS.staff, staff),

  getCoupons: (): Coupon[] => {
    const list = readJson<Coupon[] | null>(KEYS.coupons, null);
    if (!list) {
      const fresh = DEFAULT_COUPONS_SEED.map((c) => ({ ...c }));
      writeJson(KEYS.coupons, fresh);
      return fresh;
    }
    return list;
  },
  saveCoupons: (coupons: Coupon[]) => writeJson(KEYS.coupons, coupons),

  getMessages: (): ContactMessage[] => readJson<ContactMessage[]>(KEYS.messages, []),
  saveMessages: (messages: ContactMessage[]) => writeJson(KEYS.messages, messages),
};
