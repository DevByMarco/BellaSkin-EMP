import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { demoDb } from '@/lib/localFallback';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { ContactMessage } from '@/types/database';

export const MESSAGES_QUERY_KEY = ['contact_messages'] as const;

export function useContactMessages(enabled = true) {
  return useQuery({
    queryKey: MESSAGES_QUERY_KEY,
    enabled,
    queryFn: async (): Promise<ContactMessage[]> => {
      if (!isSupabaseConfigured || !supabase) {
        return demoDb.getMessages();
      }
      const { data, error } = await supabase
        .from('contact_messages')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as ContactMessage[];
    },
  });
}

export function useSubmitContactMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { name: string; email: string; subject: string; message: string }) => {
      const payload = {
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        subject: input.subject.trim(),
        message: input.message.trim(),
      };
      if (!isSupabaseConfigured || !supabase) {
        const created: ContactMessage = {
          id: crypto.randomUUID(),
          ...payload,
          is_read: false,
          created_at: new Date().toISOString(),
        };
        demoDb.saveMessages([created, ...demoDb.getMessages()]);
        return;
      }
      const { error } = await supabase.from('contact_messages').insert(payload);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: MESSAGES_QUERY_KEY });
    },
  });
}

export function useToggleMessageRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, isRead }: { id: string; isRead: boolean }) => {
      if (!isSupabaseConfigured || !supabase) {
        demoDb.saveMessages(
          demoDb.getMessages().map((m) => (m.id === id ? { ...m, is_read: !isRead } : m))
        );
        return;
      }
      const { error } = await supabase
        .from('contact_messages')
        .update({ is_read: !isRead })
        .eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: MESSAGES_QUERY_KEY });
    },
  });
}

export function useDeleteContactMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!isSupabaseConfigured || !supabase) {
        demoDb.saveMessages(demoDb.getMessages().filter((m) => m.id !== id));
        return;
      }
      const { error } = await supabase.from('contact_messages').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: MESSAGES_QUERY_KEY });
    },
  });
}
