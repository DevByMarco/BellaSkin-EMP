import { useToastStore } from '@/stores/useToastStore';

export function ToastHost() {
  const { toasts, dismissToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container position-fixed top-0 end-0 p-3" style={{ zIndex: 1085 }}>
      {toasts.map((t) => (
        <div
          key={t.id}
          className="toast show toast-bellaskin border-0 mb-2 shadow"
          role="status"
          aria-live="polite"
        >
          <div className="d-flex align-items-center p-2">
            <div className="toast-body small fw-semibold">{t.message}</div>
            <button
              type="button"
              className="btn-close btn-close-white me-2 m-auto"
              onClick={() => dismissToast(t.id)}
              aria-label="Cerrar notificación"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
