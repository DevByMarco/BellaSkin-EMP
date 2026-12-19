import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartEntry, Product } from '@/types/database';

interface CartState {
  items: CartEntry[];
  appliedCouponCode: string | null;
  pendingCouponCode: string | null;
  lastAddedAt: number;
  addProduct: (product: Pick<Product, 'id' | 'slug' | 'stock' | 'name'>, qty?: number) => {
    ok: boolean;
    reason?: string;
  };
  toggleItem: (productId: string) => void;
  toggleAll: (checked: boolean) => void;
  updateQty: (productId: string, delta: number, maxStock?: number) => { ok: boolean; reason?: string };
  removeItem: (productId: string) => void;
  removeSelected: () => void;
  clearCart: () => void;
  setAppliedCoupon: (code: string | null) => void;
  setPendingCoupon: (code: string | null) => void;
  getTotalUnits: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      appliedCouponCode: null,
      pendingCouponCode: null,
      lastAddedAt: 0,

      addProduct: (product, qty = 1) => {
        const items = get().items;
        const existing = items.find((i) => i.productId === product.id);
        const currentQty = existing?.qty ?? 0;

        if (product.stock <= 0 || currentQty + qty > product.stock) {
          return {
            ok: false,
            reason: `No hay más stock disponible de "${product.name}".`,
          };
        }

        const nextItems = existing
          ? items.map((i) =>
              i.productId === product.id
                ? { ...i, qty: i.qty + qty, selected: true }
                : i
            )
          : [...items, { productId: product.id, slug: product.slug, qty, selected: true }];

        set({ items: nextItems, lastAddedAt: Date.now() });
        return { ok: true };
      },

      toggleItem: (productId) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.productId === productId ? { ...i, selected: !i.selected } : i
          ),
        })),

      toggleAll: (checked) =>
        set((state) => ({
          items: state.items.map((i) => ({ ...i, selected: checked })),
        })),

      updateQty: (productId, delta, maxStock) => {
        const current = get().items.find((i) => i.productId === productId);
        if (!current) return { ok: false };
        const nextQty = current.qty + delta;

        if (nextQty <= 0) {
          set((state) => ({
            items: state.items.filter((i) => i.productId !== productId),
          }));
          return { ok: true };
        }

        if (maxStock !== undefined && nextQty > maxStock) {
          return { ok: false, reason: `Solo hay ${maxStock} unidades disponibles.` };
        }

        set((state) => ({
          items: state.items.map((i) =>
            i.productId === productId ? { ...i, qty: nextQty } : i
          ),
        }));
        return { ok: true };
      },

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        })),

      removeSelected: () =>
        set((state) => ({
          items: state.items.filter((i) => !i.selected),
        })),

      clearCart: () => set({ items: [], appliedCouponCode: null }),

      setAppliedCoupon: (code) => set({ appliedCouponCode: code }),
      setPendingCoupon: (code) => set({ pendingCouponCode: code }),

      getTotalUnits: () => get().items.reduce((sum, i) => sum + i.qty, 0),
    }),
    {
      name: 'bellaskin_react_cart_v1',
    }
  )
);
