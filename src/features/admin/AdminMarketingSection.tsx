import { useState, type FormEvent } from 'react';
import {
  useDeleteContactMessage,
  useToggleMessageRead,
} from '@/hooks/useContactMessages';
import { useDeleteCoupon, useUpsertCoupon } from '@/hooks/useCoupons';
import { formatOrderDate } from '@/lib/formatters';
import { useToastStore } from '@/stores/useToastStore';
import type { ContactMessage, Coupon, CouponType } from '@/types/database';

interface AdminMarketingSectionProps {
  coupons: Coupon[];
  messages: ContactMessage[];
}

export function AdminMarketingSection({ coupons, messages }: AdminMarketingSectionProps) {
  const upsertCoupon = useUpsertCoupon();
  const deleteCoupon = useDeleteCoupon();
  const toggleRead = useToggleMessageRead();
  const deleteMessage = useDeleteContactMessage();
  const showToast = useToastStore((s) => s.showToast);

  const [code, setCode] = useState('');
  const [type, setType] = useState<CouponType>('percent');
  const [value, setValue] = useState('10');
  const [label, setLabel] = useState('');

  const handleSaveCoupon = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !label.trim()) return;
    try {
      await upsertCoupon.mutateAsync({
        code,
        type,
        value: type === 'free_shipping' ? 0 : Number(value),
        label,
        is_active: true,
      });
      showToast(`Cupón ${code.trim().toUpperCase()} guardado.`);
      setCode('');
      setLabel('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al guardar cupón.');
    }
  };

  return (
    <section className="row g-4">
      {/* Mensajes de Contacto */}
      <div className="col-lg-7">
        <div className="bella-card p-3 p-md-4 h-100">
          <h2 className="h6 fw-bold mb-3 pb-2 border-bottom">
            <i className="bi bi-envelope-paper text-terracotta me-2" />
            Bandeja de Mensajes de Contacto ({messages.length})
          </h2>

          {messages.length === 0 ? (
            <p className="small text-cocoa mb-0">
              Aún no hay mensajes enviados desde el formulario de Contacto.
            </p>
          ) : (
            <div className="d-flex flex-column gap-2">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`admin-row-card ${!m.is_read ? 'border-warning' : ''}`}
                >
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                    <div>
                      <span className="fw-bold small me-2">{m.name}</span>
                      {!m.is_read && (
                        <span className="badge rounded-pill text-bg-warning text-dark">Nuevo</span>
                      )}
                      <div className="small text-cocoa">
                        {m.email} · {m.subject} · {formatOrderDate(m.created_at)}
                      </div>
                    </div>
                  </div>
                  <p className="small mb-2">{m.message}</p>
                  <div className="d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary rounded-pill py-0 px-2"
                      onClick={() =>
                        void toggleRead.mutateAsync({ id: m.id, isRead: m.is_read })
                      }
                    >
                      {m.is_read ? 'Marcar no leído' : 'Marcar leído'}
                    </button>
                    <a
                      href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject} — BellaSkin`)}`}
                      className="btn btn-sm btn-outline-terracotta py-0 px-2"
                    >
                      <i className="bi bi-reply me-1" />
                      Responder
                    </a>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger rounded-pill py-0 px-2 ms-auto"
                      onClick={() => void deleteMessage.mutateAsync(m.id)}
                    >
                      <i className="bi bi-trash3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Cupones Promocionales */}
      <div className="col-lg-5">
        <div className="bella-card p-3 p-md-4 h-100">
          <h2 className="h6 fw-bold mb-3 pb-2 border-bottom">
            <i className="bi bi-ticket-perforated text-terracotta me-2" />
            Cupones Promocionales
          </h2>

          <form onSubmit={(e) => void handleSaveCoupon(e)} className="mb-3 pb-3 border-bottom">
            <div className="row g-2 mb-2">
              <div className="col-6">
                <label className="form-label small fw-semibold mb-1">Código *</label>
                <input
                  type="text"
                  className="form-control form-control-sm text-uppercase"
                  placeholder="VERANO20"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                />
              </div>
              <div className="col-6">
                <label className="form-label small fw-semibold mb-1">Tipo</label>
                <select
                  className="form-select form-select-sm"
                  value={type}
                  onChange={(e) => setType(e.target.value as CouponType)}
                >
                  <option value="percent">% Descuento</option>
                  <option value="free_shipping">Envío gratis</option>
                </select>
              </div>
            </div>
            <div className="row g-2 mb-2">
              {type === 'percent' && (
                <div className="col-4">
                  <label className="form-label small fw-semibold mb-1">Porcentaje</label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    className="form-control form-control-sm"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    required
                  />
                </div>
              )}
              <div className={type === 'percent' ? 'col-8' : 'col-12'}>
                <label className="form-label small fw-semibold mb-1">Descripción visible *</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="20% de descuento"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn btn-terracotta btn-sm w-100">
              <i className="bi bi-plus-circle me-1" />
              Crear / Actualizar Cupón
            </button>
          </form>

          <div className="d-flex flex-column gap-2">
            {coupons.map((c) => (
              <div
                key={c.code}
                className="admin-row-card d-flex align-items-center justify-content-between gap-2"
              >
                <div>
                  <div className="fw-bold small">{c.code}</div>
                  <div className="small text-cocoa">{c.label}</div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-pill py-0 px-2"
                    onClick={() =>
                      void upsertCoupon.mutateAsync({ ...c, is_active: !c.is_active })
                    }
                  >
                    {c.is_active ? 'Activo' : 'Pausado'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger rounded-pill py-0 px-2"
                    onClick={() => void deleteCoupon.mutateAsync(c.code)}
                  >
                    <i className="bi bi-trash3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
