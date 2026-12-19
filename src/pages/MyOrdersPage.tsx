import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InvoiceModal } from '@/components/common/InvoiceModal';
import { useMyOrders } from '@/hooks/useOrders';
import { useProducts } from '@/hooks/useProducts';
import { ORDER_STATUS_META, STORE_CONFIG } from '@/lib/config';
import { formatMoney, formatOrderDate } from '@/lib/formatters';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuthStore } from '@/stores/useAuthStore';
import { useCartStore } from '@/stores/useCartStore';
import { useToastStore } from '@/stores/useToastStore';
import type { Order, OrderStatus } from '@/types/database';

const FILTERS: Array<{ value: 'all' | OrderStatus; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'confirmado', label: 'Confirmado' },
  { value: 'preparando', label: 'Preparando' },
  { value: 'en_camino', label: 'En camino' },
  { value: 'entregado', label: 'Entregado' },
];

const TRACKER_STAGES = [
  { key: 'confirmado', label: 'Confirmado', icon: 'bi-bag-check-fill', step: 1 },
  { key: 'preparando', label: 'Preparando', icon: 'bi-box-seam-fill', step: 2 },
  { key: 'en_camino', label: 'En camino', icon: 'bi-truck', step: 3 },
  { key: 'entregado', label: 'Entregado', icon: 'bi-house-heart-fill', step: 4 },
];

export function MyOrdersPage() {
  const { user, openAuthModal } = useAuthStore();
  const { data: orders = [], isLoading } = useMyOrders(user?.id);
  const { data: products = [] } = useProducts();
  const addProduct = useCartStore((s) => s.addProduct);
  const showToast = useToastStore((s) => s.showToast);
  const navigate = useNavigate();

  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  const filtered = useMemo(
    () => (filter === 'all' ? orders : orders.filter((o) => o.status === filter)),
    [orders, filter]
  );

  const handleReorder = (order: Order) => {
    let added = 0;
    for (const item of order.items) {
      const prod = products.find(
        (p) => p.id === item.product_id || p.slug === item.product_slug
      );
      if (prod && prod.stock > 0) {
        const res = addProduct(prod, Math.min(item.quantity, prod.stock));
        if (res.ok) added += 1;
      }
    }
    if (added > 0) {
      showToast(`Productos del pedido ${order.order_code} añadidos al carrito.`);
      navigate('/carrito');
    } else {
      showToast('Los productos de este pedido no tienen stock disponible ahora.');
    }
  };

  return (
    <div className="py-5">
      <section className="container py-2" style={{ maxWidth: 960 }}>
        <div className="text-center mx-auto mb-4">
          <span className="bella-eyebrow mb-2">
            {isSupabaseConfigured ? 'Seguimiento en vivo (Realtime)' : 'Seguimiento de pedidos'}
          </span>
          <h1 className="display-5 fw-bold mb-2">Mis Pedidos</h1>
          <p className="text-cocoa mb-0">
            {user
              ? `Pedidos de ${user.full_name} (${user.email})`
              : 'Inicia sesión para consultar el historial y estado de tus pedidos.'}
          </p>
        </div>

        {!user ? (
          <div className="card border-0 rounded-4 shadow-sm p-4 p-md-5 text-center">
            <i className="bi bi-person-lock fs-1 text-terracotta d-block mb-3" />
            <h2 className="h4 fw-bold mb-2">Inicia sesión para ver tus pedidos</h2>
            <p className="small text-cocoa mx-auto mb-4" style={{ maxWidth: 460 }}>
              Aquí puedes revisar el estado de preparación, el delivery asignado, tu punto de
              entrega y descargar tu factura en PDF.
            </p>
            <div className="d-flex justify-content-center flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-terracotta"
                onClick={() => openAuthModal({ forCheckout: false })}
              >
                <i className="bi bi-box-arrow-in-right me-2" />
                Iniciar Sesión / Registrarme
              </button>
              <Link to="/productos" className="btn btn-outline-terracotta">
                Explorar productos
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="d-flex flex-wrap justify-content-center gap-2 mb-4">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  className={`order-filter-pill ${filter === f.value ? 'active' : ''}`}
                  onClick={() => setFilter(f.value)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {isLoading ? (
              <div className="bella-card p-5 text-center text-cocoa">Cargando tus pedidos...</div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-5 px-3 bg-white rounded-4 border">
                <i className="bi bi-box-seam fs-1 text-terracotta d-block mb-2" />
                <p className="fw-bold mb-1">
                  {orders.length === 0
                    ? 'Aún no tienes pedidos registrados'
                    : 'No hay pedidos en este estado'}
                </p>
                <p className="small text-cocoa mb-3">
                  Cuando completes una compra con tu cuenta, podrás ver aquí su avance paso a paso.
                </p>
                <Link to="/productos" className="btn btn-sm btn-terracotta">
                  Explorar productos
                </Link>
              </div>
            ) : (
              <div className="vstack gap-3">
                {filtered.map((order) => {
                  const meta = ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.confirmado;
                  const mapsUrl =
                    order.lat != null && order.lng != null
                      ? `https://www.google.com/maps?q=${order.lat.toFixed(6)},${order.lng.toFixed(6)}`
                      : null;

                  return (
                    <article key={order.id} className="order-history-card">
                      <div className="order-card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div>
                          <span className="fw-bold text-dark me-2">{order.order_code}</span>
                          <span className="small text-cocoa">
                            {formatOrderDate(order.created_at)}
                          </span>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <span className={`order-status-badge order-status-badge--${order.status}`}>
                            <i className={`bi ${meta.icon}`} />
                            {meta.label}
                          </span>
                          <span className="fw-bold text-terracotta fs-6">
                            {formatMoney(order.total)}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 p-md-4">
                        <div className="ali-order-tracker mb-3">
                          {TRACKER_STAGES.map((st) => (
                            <div
                              key={st.key}
                              className={`tracker-stage ${st.step <= meta.step ? 'is-done' : ''}`}
                            >
                              <i className={`bi ${st.icon}`} />
                              <div>{st.label}</div>
                            </div>
                          ))}
                        </div>

                        <div className="d-flex flex-column gap-2 mb-3">
                          {order.items.map((item, idx) => (
                            <div key={`${order.id}-${idx}`} className="order-mini-item">
                              <img src={item.product_image} alt={item.product_name} />
                              <div className="flex-grow-1 min-w-0">
                                <div className="fw-bold small text-truncate">
                                  {item.product_name}
                                </div>
                                <div className="small text-cocoa">
                                  Cantidad: {item.quantity} × {formatMoney(item.unit_price)}
                                </div>
                              </div>
                              <span className="fw-bold small text-terracotta text-nowrap flex-shrink-0">
                                {formatMoney(item.line_total)}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="small text-cocoa bg-cream-soft rounded-3 p-2 px-3 border mb-3 d-flex flex-wrap justify-content-between gap-2">
                          <span>
                            <i className="bi bi-geo-alt text-terracotta me-1" />
                            {order.department}, {order.address}
                            {mapsUrl && (
                              <a
                                href={mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-terracotta fw-semibold ms-1"
                              >
                                (Ver GPS)
                              </a>
                            )}
                          </span>
                          <span>
                            <i className="bi bi-credit-card text-terracotta me-1" />
                            {order.payment_label}
                          </span>
                          {order.assigned_staff_name && (
                            <span className="w-100 text-dark pt-1 border-top">
                              <i className="bi bi-bicycle text-terracotta me-1" />
                              <strong>Delivery asignado:</strong> {order.assigned_staff_name}{' '}
                              {order.assigned_staff_phone && (
                                <span className="text-cocoa">({order.assigned_staff_phone})</span>
                              )}
                            </span>
                          )}
                        </div>

                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                          <div className="d-flex flex-wrap gap-2 order-actions-bar">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-terracotta"
                              onClick={() => setInvoiceOrder(order)}
                            >
                              <i className="bi bi-receipt me-1" />
                              Ver / Imprimir Factura
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-terracotta"
                              onClick={() => handleReorder(order)}
                            >
                              <i className="bi bi-arrow-repeat me-1" />
                              Volver a pedir
                            </button>
                            <a
                              href={`https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
                                `Hola BellaSkin, consulto por mi pedido ${order.order_code} (estado: ${meta.label}).`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                            >
                              <i className="bi bi-whatsapp me-1" />
                              Consultar
                            </a>
                          </div>
                          {order.status === 'entregado' && (
                            <span className="small text-success fw-semibold">
                              <i className="bi bi-check2-all me-1" />
                              Entrega completada
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  );
}
