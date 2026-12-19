import { useMemo, useState } from 'react';
import { InvoiceModal } from '@/components/common/InvoiceModal';
import { useDeleteOrder, useUpdateOrder } from '@/hooks/useOrders';
import { isDeliveryStaff, ORDER_STATUS_META } from '@/lib/config';
import { formatMoney, formatOrderDate, getInitials } from '@/lib/formatters';
import { useToastStore } from '@/stores/useToastStore';
import type { Order, OrderStatus, StaffMember } from '@/types/database';

interface AdminOrdersSectionProps {
  orders: Order[];
  staff: StaffMember[];
  onGoAddDelivery: () => void;
}

export function AdminOrdersSection({ orders, staff, onGoAddDelivery }: AdminOrdersSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [deliveryFilter, setDeliveryFilter] = useState<string>('all');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  const updateOrder = useUpdateOrder();
  const deleteOrder = useDeleteOrder();
  const showToast = useToastStore((s) => s.showToast);

  const activeStaff = useMemo(() => staff.filter((s) => s.status === 'activo'), [staff]);
  const drivers = useMemo(() => activeStaff.filter(isDeliveryStaff), [activeStaff]);
  const otherStaff = useMemo(() => activeStaff.filter((s) => !isDeliveryStaff(s)), [activeStaff]);

  const countActiveFor = (staffId: string) =>
    orders.filter(
      (o) => o.assigned_staff_id === staffId && o.status !== 'entregado' && o.status !== 'cancelado'
    ).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      const matchDelivery =
        deliveryFilter === 'all'
          ? true
          : deliveryFilter === 'unassigned'
            ? !o.assigned_staff_id
            : o.assigned_staff_id === deliveryFilter;
      const hay =
        `${o.order_code} ${o.customer_name} ${o.customer_email} ${o.department} ${o.address} ${o.assigned_staff_name ?? ''}`.toLowerCase();
      return matchStatus && matchDelivery && (!q || hay.includes(q));
    });
  }, [orders, search, statusFilter, deliveryFilter]);

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    try {
      await updateOrder.mutateAsync({ orderId: order.id, status: nextStatus });
      showToast(`Pedido ${order.order_code} actualizado a "${ORDER_STATUS_META[nextStatus].label}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al actualizar estado.');
    }
  };

  const handleAssignDelivery = async (order: Order, staffId: string) => {
    try {
      await updateOrder.mutateAsync({ orderId: order.id, assignedStaffId: staffId || null });
      const member = activeStaff.find((s) => s.id === staffId);
      showToast(
        member
          ? `Delivery ${member.full_name} asignado a ${order.order_code}.`
          : `Delivery removido de ${order.order_code}.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al asignar delivery.');
    }
  };

  const handleDispatch = async (order: Order) => {
    try {
      await updateOrder.mutateAsync({ orderId: order.id, status: 'en_camino' });
      showToast(
        `Pedido ${order.order_code} despachado (En camino con ${order.assigned_staff_name ?? 'delivery'}).`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al despachar.');
    }
  };

  const handleDelete = async (order: Order) => {
    if (!window.confirm(`¿Eliminar el pedido ${order.order_code}?`)) return;
    try {
      await deleteOrder.mutateAsync(order.id);
      showToast(`Pedido ${order.order_code} eliminado.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al eliminar pedido.');
    }
  };

  return (
    <section>
      {/* Roster de Deliverys */}
      <div className="bella-card p-3 mb-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <div>
            <h2 className="h6 fw-bold mb-0">
              <i className="bi bi-bicycle text-terracotta me-1" />
              Deliverys / Repartidores Activos
            </h2>
            <span className="small text-cocoa">
              Haz clic en un repartidor para filtrar sus pedidos asignados o asigna uno abajo en
              cada orden.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline-terracotta"
            onClick={onGoAddDelivery}
          >
            <i className="bi bi-person-plus me-1" />
            Registrar Delivery
          </button>
        </div>

        <div className="d-flex flex-wrap gap-2">
          {drivers.length === 0 ? (
            <span className="small text-cocoa">
              No hay deliverys activos. Haz clic en <strong>Registrar Delivery</strong> para agregar
              uno.
            </span>
          ) : (
            drivers.map((driver) => {
              const activeCount = countActiveFor(driver.id);
              const isSelected = deliveryFilter === driver.id;
              return (
                <button
                  key={driver.id}
                  type="button"
                  className={`delivery-driver-chip ${isSelected ? 'is-active' : ''}`}
                  onClick={() =>
                    setDeliveryFilter((prev) => (prev === driver.id ? 'all' : driver.id))
                  }
                >
                  <span className="delivery-driver-avatar">{getInitials(driver.full_name)}</span>
                  <div>
                    <div className="fw-bold small text-dark lh-1">{driver.full_name}</div>
                    <div className="text-cocoa" style={{ fontSize: '0.72rem' }}>
                      {driver.department} · {driver.phone}
                    </div>
                  </div>
                  <span
                    className={`badge rounded-pill ${
                      activeCount > 0 ? 'text-bg-warning text-dark' : 'text-bg-success'
                    } ms-1`}
                  >
                    {activeCount > 0 ? `${activeCount} en ruta` : 'Disponible'}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Filtros */}
      <div className="bella-card p-3 mb-3 d-flex flex-wrap gap-2 align-items-center justify-content-between">
        <div className="input-group input-group-sm" style={{ maxWidth: 340 }}>
          <span className="input-group-text bg-white">
            <i className="bi bi-search" />
          </span>
          <input
            type="text"
            className="form-control"
            placeholder="Buscar por orden, cliente, correo o ciudad..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="d-flex flex-wrap gap-2">
          <select
            className="form-select form-select-sm"
            style={{ width: 'auto', minWidth: 190 }}
            value={deliveryFilter}
            onChange={(e) => setDeliveryFilter(e.target.value)}
          >
            <option value="all">Todos los deliverys</option>
            <option value="unassigned">Sin delivery asignado</option>
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.full_name} ({d.department})
              </option>
            ))}
          </select>
          <select
            className="form-select form-select-sm"
            style={{ width: 'auto', minWidth: 170 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
          >
            <option value="all">Todos los estados</option>
            <option value="confirmado">Confirmado</option>
            <option value="preparando">Preparando</option>
            <option value="en_camino">En camino</option>
            <option value="entregado">Entregado</option>
            <option value="cancelado">Cancelado</option>
          </select>
        </div>
      </div>

      {/* Lista de Pedidos */}
      <div className="d-flex flex-column gap-3">
        {filtered.length === 0 ? (
          <div className="bella-card p-4 text-center small text-cocoa">
            No hay pedidos que coincidan con el filtro actual.
          </div>
        ) : (
          filtered.map((order) => {
            const meta = ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.confirmado;
            const itemsText = order.items.map((i) => `${i.quantity}× ${i.product_name}`).join(' · ');
            const mapsUrl =
              order.lat != null && order.lng != null
                ? `https://www.google.com/maps?q=${order.lat.toFixed(6)},${order.lng.toFixed(6)}`
                : null;
            const driverDigits = (order.assigned_staff_phone ?? '').replace(/\D/g, '');
            const routeMsg = encodeURIComponent(
              `Hola ${order.assigned_staff_name ?? 'Delivery'}, tienes asignado el pedido BellaSkin ${order.order_code}.\n` +
                `Cliente: ${order.customer_name} (${order.customer_phone})\n` +
                `Entrega: ${order.department}, ${order.address}\n` +
                `Productos: ${itemsText}\n` +
                `Total: ${formatMoney(order.total)}` +
                (mapsUrl ? `\nMapa: ${mapsUrl}` : '')
            );
            const waDriverUrl = driverDigits
              ? `https://wa.me/${driverDigits}?text=${routeMsg}`
              : `https://wa.me/?text=${routeMsg}`;

            return (
              <article key={order.id} className="admin-row-card">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 pb-2 mb-2 border-bottom">
                  <div>
                    <span className="fw-bold text-dark me-2">{order.order_code}</span>
                    <span className={`order-status-badge order-status-badge--${order.status}`}>
                      <i className={`bi ${meta.icon}`} />
                      {meta.label}
                    </span>
                    <div className="small text-cocoa mt-1">
                      <strong>Cliente:</strong> {order.customer_name} ({order.customer_email}) ·{' '}
                      {formatOrderDate(order.created_at)}
                    </div>
                  </div>
                  <div className="text-end">
                    <div className="fw-bold text-terracotta fs-5">{formatMoney(order.total)}</div>
                    <div className="small text-cocoa">{order.payment_label}</div>
                  </div>
                </div>

                <div className="small text-dark mb-2">
                  <strong>Productos:</strong> {itemsText}
                </div>

                <div className="small text-cocoa mb-3">
                  <i className="bi bi-geo-alt-fill text-terracotta me-1" />
                  {order.department}, {order.address}
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-terracotta fw-semibold ms-1"
                    >
                      (Abrir mapa)
                    </a>
                  )}
                </div>

                {order.assigned_staff_name ? (
                  <div className="delivery-assigned-banner d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 small">
                    <div>
                      <i className="bi bi-bicycle text-terracotta me-1" />
                      <strong>Delivery asignado:</strong> {order.assigned_staff_name}
                      {order.assigned_staff_phone && (
                        <span className="text-cocoa ms-1">({order.assigned_staff_phone})</span>
                      )}
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                      {order.status !== 'en_camino' && order.status !== 'entregado' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-terracotta py-0 px-2"
                          onClick={() => void handleDispatch(order)}
                        >
                          <i className="bi bi-send me-1" />
                          Despachar (En camino)
                        </button>
                      )}
                      <a
                        href={waDriverUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm btn-outline-terracotta py-0 px-2"
                      >
                        <i className="bi bi-whatsapp me-1" />
                        Enviar ruta al delivery
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="small text-cocoa mb-3 fst-italic">
                    <i className="bi bi-exclamation-circle text-warning me-1" />
                    Pendiente de asignar un delivery para despacho.
                  </div>
                )}

                <div className="row g-2 align-items-center">
                  <div className="col-sm-4">
                    <label className="form-label mb-1 text-cocoa" style={{ fontSize: '0.72rem' }}>
                      Estado del pedido
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={order.status}
                      onChange={(e) => void handleStatusChange(order, e.target.value as OrderStatus)}
                    >
                      <option value="confirmado">Confirmado</option>
                      <option value="preparando">Preparando</option>
                      <option value="en_camino">En camino</option>
                      <option value="entregado">Entregado</option>
                      <option value="cancelado">Cancelado</option>
                    </select>
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label mb-1 text-cocoa" style={{ fontSize: '0.72rem' }}>
                      Asignar Delivery
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={order.assigned_staff_id ?? ''}
                      onChange={(e) => void handleAssignDelivery(order, e.target.value)}
                    >
                      <option value="">Sin delivery asignado</option>
                      {drivers.length > 0 && (
                        <optgroup label="Deliverys / Repartidores">
                          {drivers.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.full_name} · {d.department} ({countActiveFor(d.id)} en ruta)
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {otherStaff.length > 0 && (
                        <optgroup label="Otro personal">
                          {otherStaff.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.full_name} ({s.role})
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>
                  <div className="col-sm-4 d-flex justify-content-sm-end gap-2 pt-sm-3">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-terracotta"
                      onClick={() => setInvoiceOrder(order)}
                    >
                      <i className="bi bi-receipt" /> Factura
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger rounded-pill px-3"
                      onClick={() => void handleDelete(order)}
                      aria-label="Eliminar pedido"
                    >
                      <i className="bi bi-trash3" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </section>
  );
}
