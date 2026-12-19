import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { demoDb } from '@/lib/localFallback';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Coupon, CouponType } from '@/types/database';

export const COUPONS_QUERY_KEY = ['coupons'] as const;

export function useCoupons(includeInactive = false) {
  return useQuery({
    queryKey: [...COUPONS_QUERY_KEY, { includeInactive }],
    queryFn: async (): Promise<Coupon[]> => {
      if (!isSupabaseConfigured || !supabase) {
        const list = demoDb.getCoupons();
        return includeInactive ? list : list.filter((c) => c.is_active);
      }

      let query = supabase.from('coupons').select('*').order('code', { ascending: true });
      if (!includeInactive) {
        query = query.eq('is_active', true);
      }
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((c) => ({
        ...c,
        value: Number(c.value),
      })) as Coupon[];
    },
  });
}

export function useUpsertCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      code: string;
      type: CouponType;
      value: number;
      label: string;
      is_active: boolean;
    }) => {
      const payload = {
        code: input.code.trim().toUpperCase(),
        type: input.type,
        value: input.type === 'free_shipping' ? 0 : Number(input.value),
        label: input.label.trim(),
        is_active: input.is_active,
      };
      if (!isSupabaseConfigured || !supabase) {
        const list = demoDb.getCoupons().filter((c) => c.code !== payload.code);
        demoDb.saveCoupons([payload, ...list]);
        return;
      }
      const { error } = await supabase.from('coupons').upsert(payload, { onConflict: 'code' });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: COUPONS_QUERY_KEY });
    },
  });
}

export function useDeleteCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      if (!isSupabaseConfigured || !supabase) {
        demoDb.saveCoupons(demoDb.getCoupons().filter((c) => c.code !== code));
        return;
      }
      const { error } = await supabase.from('coupons').delete().eq('code', code);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: COUPONS_QUERY_KEY });
    },
  });
}
