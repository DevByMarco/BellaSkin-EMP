import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useToastStore } from '@/stores/useToastStore';
import type { AppNotification, NotificationAudience } from '@/types/database';

export const NOTIFICATIONS_QUERY_KEY = ['notifications'] as const;

export function useNotifications(userId: string | undefined, audience: NotificationAudience) {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !userId) return;
    const channelName = `realtime-notif-${audience}-${userId}-${Math.random().toString(36).slice(2, 10)}`;

    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new as Partial<AppNotification>;
            if (row.audience === audience && row.title) {
              showToast(`🔔 ${row.title}`);
            }
          }
          void queryClient.invalidateQueries({
            queryKey: [...NOTIFICATIONS_QUERY_KEY, userId, audience],
          });
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [queryClient, userId, audience, showToast]);

  return useQuery({
    queryKey: [...NOTIFICATIONS_QUERY_KEY, userId, audience],
    enabled: Boolean(userId),
    queryFn: async (): Promise<AppNotification[]> => {
      if (!userId || !isSupabaseConfigured || !supabase) return [];

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .eq('audience', audience)
        .order('created_at', { ascending: false })
        .limit(30);

      if (error) throw new Error(error.message);
      return (data ?? []) as AppNotification[];
    },
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!isSupabaseConfigured || !supabase) return;
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, audience }: { userId: string; audience: NotificationAudience }) => {
      if (!isSupabaseConfigured || !supabase) return;
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('audience', audience)
        .eq('is_read', false);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!isSupabaseConfigured || !supabase) return;
      const { error } = await supabase.from('notifications').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
    },
  });
}

export function useClearReadNotifications() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, audience }: { userId: string; audience: NotificationAudience }) => {
      if (!isSupabaseConfigured || !supabase) return;
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', userId)
        .eq('audience', audience)
        .eq('is_read', true);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
    },
  });
}
