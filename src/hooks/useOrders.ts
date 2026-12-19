import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { STORE_CONFIG } from '@/lib/config';
import { demoDb } from '@/lib/localFallback';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { PRODUCTS_QUERY_KEY } from '@/hooks/useProducts';
import type { Order, OrderStatus, PaymentMethod, ShippingMethod } from '@/types/database';

export const ORDERS_QUERY_KEY = ['orders'] as const;

function normalizeOrder(raw: Record<string, unknown>): Order {
  const items = Array.isArray(raw.order_items)
    ? raw.order_items
    : Array.isArray(raw.items)
      ? raw.items
      : [];

  return {
    ...(raw as unknown as Order),
    subtotal: Number(raw.subtotal ?? 0),
    discount: Number(raw.discount ?? 0),
    shipping_cost: Number(raw.shipping_cost ?? 0),
    total: Number(raw.total ?? 0),
    items: items.map((it: Record<string, unknown>) => ({
      id: it.id as string | undefined,
      order_id: it.order_id as string | undefined,
      product_id: (it.product_id as string | null) ?? null,
      product_slug: (it.product_slug as string | null) ?? null,
      product_name: String(it.product_name ?? ''),
      product_image: String(it.product_image ?? ''),
      unit_price: Number(it.unit_price ?? 0),
      quantity: Number(it.quantity ?? 1),
      line_total: Number(it.line_total ?? 0),
    })),
  };
}

export function useMyOrders(userId?: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !userId) return;
    const channelName = `realtime-my-orders-${userId}-${Math.random().toString(36).slice(2, 10)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: [...ORDERS_QUERY_KEY, 'mine', userId] });
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [queryClient, userId]);

  return useQuery({
    queryKey: [...ORDERS_QUERY_KEY, 'mine', userId],
    enabled: Boolean(userId),
    queryFn: async (): Promise<Order[]> => {
      if (!userId) return [];
      if (!isSupabaseConfigured || !supabase) {
        return demoDb.getOrders().filter((o) => o.user_id === userId);
      }

      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => normalizeOrder(row as Record<string, unknown>));
    },
  });
}

export function useAllOrders(enabled = true) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !enabled) return;
    const channelName = `realtime-admin-orders-${Math.random().toString(36).slice(2, 10)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          void queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [queryClient, enabled]);

  return useQuery({
    queryKey: [...ORDERS_QUERY_KEY, 'all'],
    enabled,
    queryFn: async (): Promise<Order[]> => {
      if (!isSupabaseConfigured || !supabase) {
        return demoDb.getOrders();
      }

      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => normalizeOrder(row as Record<string, unknown>));
    },
  });
}

export interface CreateOrderPayload {
  userId: string;
  items: Array<{ product_id: string; quantity: number }>;
  customerName: string;
  taxId: string;
  customerEmail: string;
  customerPhone: string;
  department: string;
  address: string;
  deliveryNote?: string;
  lat?: number;
  lng?: number;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  paymentLabel: string;
  paymentRef?: string;
  couponCode?: string | null;
}

export function useCreateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateOrderPayload): Promise<Order> => {
      if (!isSupabaseConfigured || !supabase) {
        const products = demoDb.getProducts();
        const coupons = demoDb.getCoupons();

        let subtotal = 0;
        const orderItems = payload.items.map((entry) => {
          const prod = products.find((p) => p.id === entry.product_id);
          if (!prod) throw new Error('Producto no encontrado.');
          if (prod.stock < entry.quantity) {
            throw new Error(`Stock insuficiente para "${prod.name}".`);
          }
          const lineTotal = Number((prod.price * entry.quantity).toFixed(2));
          subtotal += lineTotal;
          return {
            product_id: prod.id,
            product_slug: prod.slug,
            product_name: prod.name,
            product_image: prod.image_url,
            unit_price: prod.price,
            quantity: entry.quantity,
            line_total: lineTotal,
          };
        });

        const coupon = payload.couponCode
          ? coupons.find((c) => c.code === payload.couponCode?.toUpperCase() && c.is_active)
          : undefined;
        const discount =
          coupon && coupon.type === 'percent'
            ? Number((subtotal * (coupon.value / 100)).toFixed(2))
            : 0;

        const shipOpt = STORE_CONFIG.shippingOptions[payload.shippingMethod];
        let shippingCost = 0;
        if (payload.shippingMethod === 'pickup') shippingCost = 0;
        else if (payload.shippingMethod === 'express') shippingCost = shipOpt.cost;
        else {
          shippingCost =
            coupon?.type === 'free_shipping' || subtotal >= STORE_CONFIG.freeShippingThreshold
              ? 0
              : shipOpt.cost;
        }

        const total = Math.max(0, Number((subtotal - discount + shippingCost).toFixed(2)));
        const orderCode = `BS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

        const created: Order = {
          id: crypto.randomUUID(),
          order_code: orderCode,
          user_id: payload.userId,
          status: 'confirmado',
          customer_name: payload.customerName,
          tax_id: payload.taxId,
          customer_email: payload.customerEmail,
          customer_phone: payload.customerPhone,
          department: payload.department,
          address: payload.address,
          delivery_note: payload.deliveryNote || null,
          lat: payload.lat ?? null,
          lng: payload.lng ?? null,
          shipping_method: payload.shippingMethod,
          shipping_label: shipOpt.label,
          payment_method: payload.paymentMethod,
          payment_label: payload.paymentLabel,
          payment_ref: payload.paymentRef || null,
          coupon_code: coupon?.code ?? null,
          subtotal,
          discount,
          shipping_cost: shippingCost,
          total,
          created_at: new Date().toISOString(),
          items: orderItems,
        };

        // Descontar inventario
        const nextProducts = products.map((p) => {
          const bought = payload.items.find((i) => i.product_id === p.id);
          return bought ? { ...p, stock: Math.max(0, p.stock - bought.quantity) } : p;
        });
        demoDb.saveProducts(nextProducts);
        demoDb.saveOrders([created, ...demoDb.getOrders()]);
        return created;
      }

      const { data, error } = await supabase.rpc('create_order_atomic', {
        p_items: payload.items,
        p_customer_name: payload.customerName,
        p_tax_id: payload.taxId,
        p_customer_email: payload.customerEmail,
        p_customer_phone: payload.customerPhone,
        p_department: payload.department,
        p_address: payload.address,
        p_delivery_note: payload.deliveryNote || null,
        p_lat: payload.lat ?? null,
        p_lng: payload.lng ?? null,
        p_shipping_method: payload.shippingMethod,
        p_payment_method: payload.paymentMethod,
        p_payment_label: payload.paymentLabel,
        p_payment_ref: payload.paymentRef || null,
        p_coupon_code: payload.couponCode || null,
      });

      if (error) throw new Error(error.message);

      const rpcRes = data as Record<string, unknown>;
      return normalizeOrder({
        ...rpcRes,
        user_id: payload.userId,
        customer_name: payload.customerName,
        tax_id: payload.taxId,
        customer_email: payload.customerEmail,
        customer_phone: payload.customerPhone,
        department: payload.department,
        address: payload.address,
        delivery_note: payload.deliveryNote || null,
        lat: payload.lat ?? null,
        lng: payload.lng ?? null,
        shipping_method: payload.shippingMethod,
        payment_method: payload.paymentMethod,
        payment_label: payload.paymentLabel,
        payment_ref: payload.paymentRef || null,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });
    },
  });
}

export function useUpdateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
      status,
      assignedStaffId,
    }: {
      orderId: string;
      status?: OrderStatus;
      assignedStaffId?: string | null;
    }) => {
      if (!isSupabaseConfigured || !supabase) {
        const staffList = demoDb.getStaff();
        const updated = demoDb.getOrders().map((o) => {
          if (o.id !== orderId) return o;
          const next = { ...o };
          if (status !== undefined) next.status = status;
          if (assignedStaffId !== undefined) {
            next.assigned_staff_id = assignedStaffId;
            const member = staffList.find((s) => s.id === assignedStaffId);
            next.assigned_staff_name = member?.full_name ?? null;
            next.assigned_staff_phone = member?.phone ?? null;
          }
          return next;
        });
        demoDb.saveOrders(updated);
        return;
      }

      const patch: Record<string, unknown> = {};
      if (status !== undefined) patch.status = status;
      if (assignedStaffId !== undefined) patch.assigned_staff_id = assignedStaffId || null;

      const { error } = await supabase.from('orders').update(patch).eq('id', orderId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
    },
  });
}

export function useDeleteOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: string) => {
      if (!isSupabaseConfigured || !supabase) {
        demoDb.saveOrders(demoDb.getOrders().filter((o) => o.id !== orderId));
        return;
      }
      const { error } = await supabase.from('orders').delete().eq('id', orderId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
    },
  });
}
