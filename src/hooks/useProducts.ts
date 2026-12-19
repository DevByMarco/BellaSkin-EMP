import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DEFAULT_PRODUCTS_SEED } from '@/lib/config';
import { slugify } from '@/lib/formatters';
import { demoDb } from '@/lib/localFallback';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Product, ProductCategory } from '@/types/database';

export const PRODUCTS_QUERY_KEY = ['products'] as const;

export function useProducts(includeInactive = false) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const channelName = `realtime-products-${Math.random().toString(36).slice(2, 10)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        () => {
          void queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [queryClient]);

  return useQuery({
    queryKey: [...PRODUCTS_QUERY_KEY, { includeInactive }],
    queryFn: async (): Promise<Product[]> => {
      if (!isSupabaseConfigured || !supabase) {
        const list = demoDb.getProducts();
        return includeInactive ? list : list.filter((p) => p.is_active);
      }

      let query = supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: true });

      if (!includeInactive) {
        query = query.eq('is_active', true);
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((p) => ({
        ...p,
        price: Number(p.price),
        stock: Number(p.stock),
        tags: Array.isArray(p.tags) ? p.tags : [],
        benefits: Array.isArray(p.benefits) ? p.benefits : [],
      })) as Product[];
    },
  });
}

export interface ProductInput {
  id?: string;
  name: string;
  category: ProductCategory;
  badge: string;
  price: number;
  stock: number;
  image_url: string;
  tags: string[];
  short_desc: string;
  benefits?: string[];
  is_active?: boolean;
}

export function useUpsertProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ProductInput) => {
      const payload = {
        name: input.name.trim(),
        category: input.category,
        badge: input.badge.trim(),
        price: Number(input.price),
        stock: Math.max(0, Math.floor(Number(input.stock))),
        image_url: input.image_url.trim(),
        tags: input.tags.length > 0 ? input.tags : ['BellaSkin'],
        short_desc: input.short_desc.trim(),
        benefits:
          input.benefits && input.benefits.length > 0
            ? input.benefits
            : [
                input.short_desc.trim(),
                'Fórmula dermatológicamente probada.',
                'Haz una prueba de parche antes de usar.',
              ],
        is_active: input.is_active ?? true,
      };

      if (!isSupabaseConfigured || !supabase) {
        const current = demoDb.getProducts();
        if (input.id) {
          const updated = current.map((p) => (p.id === input.id ? { ...p, ...payload } : p));
          demoDb.saveProducts(updated);
          return;
        }
        const created: Product = {
          id: crypto.randomUUID(),
          slug: `${slugify(payload.name)}-${Date.now().toString().slice(-4)}`,
          ...payload,
        };
        demoDb.saveProducts([created, ...current]);
        return;
      }

      if (input.id) {
        const { error } = await supabase.from('products').update(payload).eq('id', input.id);
        if (error) throw new Error(error.message);
      } else {
        const slug = `${slugify(payload.name)}-${Date.now().toString().slice(-4)}`;
        const { error } = await supabase.from('products').insert({ ...payload, slug });
        if (error) throw new Error(error.message);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });
    },
  });
}

export function useAdjustStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, currentStock, delta }: { id: string; currentStock: number; delta: number }) => {
      const nextStock = Math.max(0, currentStock + delta);
      if (!isSupabaseConfigured || !supabase) {
        const updated = demoDb
          .getProducts()
          .map((p) => (p.id === id ? { ...p, stock: nextStock } : p));
        demoDb.saveProducts(updated);
        return;
      }
      const { error } = await supabase.from('products').update({ stock: nextStock }).eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!isSupabaseConfigured || !supabase) {
        demoDb.saveProducts(demoDb.getProducts().filter((p) => p.id !== id));
        return;
      }
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });
    },
  });
}

export function useResetDemoProducts() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!isSupabaseConfigured || !supabase) {
        demoDb.saveProducts(DEFAULT_PRODUCTS_SEED.map((p) => ({ ...p })));
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });
    },
  });
}

export function useUploadProductImage() {
  return useMutation({
    mutationFn: async (file: File): Promise<string> => {
      if (!isSupabaseConfigured || !supabase) {
        return await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () =>
            typeof reader.result === 'string'
              ? resolve(reader.result)
              : reject(new Error('No se pudo leer la imagen.'));
          reader.onerror = () => reject(new Error('Error al leer la imagen.'));
          reader.readAsDataURL(file);
        });
      }

      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const filePath = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error } = await supabase.storage
        .from('product-images')
        .upload(filePath, file, { upsert: true, contentType: file.type });

      if (error) throw new Error(error.message);

      const { data } = supabase.storage.from('product-images').getPublicUrl(filePath);
      return data.publicUrl;
    },
  });
}
