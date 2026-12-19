import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useClearReadNotifications,
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/hooks/useNotifications';
import { formatOrderDate } from '@/lib/formatters';
import { useAuthStore } from '@/stores/useAuthStore';
import type { AppNotification, NotificationAudience, NotificationKind } from '@/types/database';

interface NotificationBellProps {
  audience: NotificationAudience;
  onNavigateLink?: (link: string) => void;
}

const KIND_STYLE: Record<NotificationKind, { icon: string; bg: string; color: string }> = {
  order: { icon: 'bi-bag-check-fill', bg: 'var(--bella-peach)', color: 'var(--bella-terracotta)' },
  delivery: { icon: 'bi-bicycle', bg: '#DCEEFF', color: '#0D5AA7' },
  message: { icon: 'bi-envelope-paper-fill', bg: 'var(--bella-gold-soft)', color: '#6B4C07' },
  stock: { icon: 'bi-exclamation-triangle-fill', bg: '#FEE2E2', color: '#991B1B' },
  info: { icon: 'bi-bell-fill', bg: 'var(--bella-cream)', color: 'var(--bella-espresso)' },
};

function formatTimeAgo(iso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Ahora';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `Hace ${diffDays} d`;
  return formatOrderDate(iso);
}

export function NotificationBell({ audience, onNavigateLink }: NotificationBellProps) {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const { data: notifications = [] } = useNotifications(user?.id, audience);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const deleteNotif = useDeleteNotification();
  const clearRead = useClearReadNotifications();

  const [open, setOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  if (!user) return null;

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const hasRead = notifications.some((n) => n.is_read);

  const handleToggle = () => {
    setNowMs(Date.now());
    setOpen((prev) => !prev);
  };

  const handleItemClick = (n: AppNotification) => {
    if (!n.is_read) {
      void markRead.mutateAsync(n.id);
    }
    setOpen(false);
    if (n.link) {
      if (onNavigateLink) {
        onNavigateLink(n.link);
      } else if (n.link.startsWith('/')) {
        navigate(n.link);
      }
    }
  };

  return (
    <div className="position-relative" ref={wrapRef}>
      <button
        type="button"
        className={`notif-bell-btn ${unreadCount > 0 ? 'has-unread' : ''}`}
        onClick={handleToggle}
        aria-expanded={open}
        aria-label={
          unreadCount > 0 ? `Notificaciones (${unreadCount} sin leer)` : 'Notificaciones'
        }
        title="Notificaciones"
      >
        <i className={`bi ${unreadCount > 0 ? 'bi-bell-fill' : 'bi-bell'}`} />
        {unreadCount > 0 && (
          <span className="notif-badge-count">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-dropdown-card position-absolute end-0 mt-2">
          <div className="notif-dropdown-header">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-bell-fill text-terracotta" />
              <span className="fw-bold small text-dark">
                {audience === 'admin' ? 'Alertas Admin' : 'Mis Notificaciones'}
              </span>
              {unreadCount > 0 && (
                <span className="badge rounded-pill text-bg-warning text-dark">
                  {unreadCount} nuevas
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-link btn-sm text-terracotta text-decoration-none p-0 fw-semibold"
                style={{ fontSize: '0.75rem' }}
                onClick={() => void markAllRead.mutateAsync({ userId: user.id, audience })}
              >
                Marcar leídas
              </button>
            )}
          </div>

          <div className="notif-dropdown-list">
            {notifications.length === 0 ? (
              <div className="text-center py-4 px-3">
                <i className="bi bi-bell-slash fs-3 text-cocoa opacity-50 d-block mb-1" />
                <div className="small fw-semibold text-dark">Sin notificaciones todavía</div>
                <div className="text-cocoa" style={{ fontSize: '0.76rem' }}>
                  {audience === 'admin'
                    ? 'Aquí verás nuevos pedidos, mensajes de contacto y alertas de stock.'
                    : 'Te avisaremos aquí cuando tu pedido cambie de estado o tenga delivery.'}
                </div>
              </div>
            ) : (
              notifications.map((n) => {
                const st = KIND_STYLE[n.kind] ?? KIND_STYLE.info;
                return (
                  <div
                    key={n.id}
                    className={`notif-item ${!n.is_read ? 'is-unread' : ''}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleItemClick(n)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') handleItemClick(n);
                    }}
                  >
                    <span
                      className="notif-item-icon"
                      style={{ backgroundColor: st.bg, color: st.color }}
                    >
                      <i className={`bi ${st.icon}`} />
                    </span>

                    <div className="flex-grow-1 min-w-0">
                      <div className="d-flex align-items-start justify-content-between gap-2">
                        <span className="fw-bold small text-dark lh-sm">{n.title}</span>
                        {!n.is_read && <span className="notif-unread-dot" aria-hidden="true" />}
                      </div>
                      <p className="text-cocoa mb-1 lh-sm" style={{ fontSize: '0.78rem' }}>
                        {n.body}
                      </p>
                      <span className="text-cocoa opacity-75" style={{ fontSize: '0.7rem' }}>
                        {formatTimeAgo(n.created_at, nowMs)}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="notif-delete-btn"
                      aria-label="Eliminar notificación"
                      onClick={(e) => {
                        e.stopPropagation();
                        void deleteNotif.mutateAsync(n.id);
                      }}
                    >
                      <i className="bi bi-x" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {hasRead && (
            <div className="px-3 py-2 border-top bg-cream-soft text-center">
              <button
                type="button"
                className="btn btn-link btn-sm text-cocoa text-decoration-none p-0"
                style={{ fontSize: '0.76rem' }}
                onClick={() => void clearRead.mutateAsync({ userId: user.id, audience })}
              >
                <i className="bi bi-trash3 me-1" />
                Limpiar notificaciones leídas
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
