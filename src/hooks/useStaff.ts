import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { demoDb } from '@/lib/localFallback';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { StaffMember, StaffStatus } from '@/types/database';

export const STAFF_QUERY_KEY = ['staff'] as const;

export function useStaff(enabled = true) {
  return useQuery({
    queryKey: STAFF_QUERY_KEY,
    enabled,
    queryFn: async (): Promise<StaffMember[]> => {
      if (!isSupabaseConfigured || !supabase) {
        return demoDb.getStaff();
      }
      const { data, error } = await supabase
        .from('staff')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as StaffMember[];
    },
  });
}

export interface StaffInput {
  id?: string;
  full_name: string;
  role: string;
  department: string;
  phone: string;
  email: string;
  status: StaffStatus;
}

export function useUpsertStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: StaffInput) => {
      const payload = {
        full_name: input.full_name.trim(),
        role: input.role,
        department: input.department,
        phone: input.phone.trim(),
        email: input.email.trim().toLowerCase(),
        status: input.status,
      };

      if (!isSupabaseConfigured || !supabase) {
        const list = demoDb.getStaff();
        if (input.id) {
          demoDb.saveStaff(list.map((s) => (s.id === input.id ? { ...s, ...payload } : s)));
        } else {
          demoDb.saveStaff([{ id: crypto.randomUUID(), ...payload }, ...list]);
        }
        return;
      }

      if (input.id) {
        const { error } = await supabase.from('staff').update(payload).eq('id', input.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase.from('staff').insert(payload);
        if (error) throw new Error(error.message);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STAFF_QUERY_KEY });
    },
  });
}

export function useToggleStaffStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, currentStatus }: { id: string; currentStatus: StaffStatus }) => {
      const next: StaffStatus = currentStatus === 'activo' ? 'inactivo' : 'activo';
      if (!isSupabaseConfigured || !supabase) {
        demoDb.saveStaff(
          demoDb.getStaff().map((s) => (s.id === id ? { ...s, status: next } : s))
        );
        return;
      }
      const { error } = await supabase.from('staff').update({ status: next }).eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STAFF_QUERY_KEY });
    },
  });
}

export function useDeleteStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!isSupabaseConfigured || !supabase) {
        demoDb.saveStaff(demoDb.getStaff().filter((s) => s.id !== id));
        return;
      }
      const { error } = await supabase.from('staff').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STAFF_QUERY_KEY });
    },
  });
}
