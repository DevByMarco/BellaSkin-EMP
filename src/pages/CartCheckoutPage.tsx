import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { InvoiceModal } from '@/components/common/InvoiceModal';
import { DeliveryMap } from '@/features/checkout/DeliveryMap';
import { useCoupons } from '@/hooks/useCoupons';
import { useCreateOrder } from '@/hooks/useOrders';
import { useProducts } from '@/hooks/useProducts';
import { BOLIVIA_DEPARTMENTS, BOLIVIA_DEPT_COORDS, STORE_CONFIG } from '@/lib/config';
import { buildOrderInvoiceHtml, copyToClipboard, formatMoney } from '@/lib/formatters';
import { useAuthStore } from '@/stores/useAuthStore';
import { useCartStore } from '@/stores/useCartStore';
import { useToastStore } from '@/stores/useToastStore';
import type { Order, PaymentMethod, ShippingMethod } from '@/types/database';

export function CartCheckoutPage() {
  const { data: products = [] } = useProducts();
  const { data: coupons = [] } = useCoupons();
  const createOrder = useCreateOrder();
  const { user, openAuthModal } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const {
    items: cartEntries,
    appliedCouponCode,
    pendingCouponCode,
    toggleItem,
    toggleAll,
    updateQty,
    removeItem,
    removeSelected,
    clearCart,
    setAppliedCoupon,
    setPendingCoupon,
  } = useCartStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [couponDraft, setCouponDraft] = useState<string | null>(null);
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qr');

  // Formulario paso 2 (deriva defaults del perfil si el usuario no escribió aún)
  const [billNameDraft, setBillName] = useState<string | null>(null);
  const [billTaxIdDraft, setBillTaxId] = useState<string | null>(null);
  const [billEmailDraft, setBillEmail] = useState<string | null>(null);
  const [billPhoneDraft, setBillPhone] = useState<string | null>(null);
  const [billCityDraft, setBillCity] = useState<string | null>(null);
  const [billAddress, setBillAddress] = useState('');
  const [billNote, setBillNote] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(
    BOLIVIA_DEPT_COORDS['santa cruz']
  );

  const billName = billNameDraft ?? user?.full_name ?? '';
  const billTaxId = billTaxIdDraft ?? user?.tax_id ?? '';
  const billEmail = billEmailDraft ?? user?.email ?? '';
  const billPhone = billPhoneDraft ?? user?.phone ?? '';
  const billCity = billCityDraft ?? user?.department ?? 'Santa Cruz';
  const couponInput = couponDraft ?? appliedCouponCode ?? '';

  // Pago paso 3
  const [qrRef, setQrRef] = useState('');
  const [bankRef, setBankRef] = useState('');
  const [cryptoCoin, setCryptoCoin] = useState<'USDT' | 'USDC' | 'BTC' | 'ETH'>('USDT');
  const [cryptoHash, setCryptoHash] = useState('');

  // Confirmación paso 4
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Aplicar cupón pendiente desde cintillo navideño
  useEffect(() => {
    if (!pendingCouponCode || coupons.length === 0) return;
    const found = coupons.find((c) => c.code === pendingCouponCode.toUpperCase() && c.is_active);
    if (found) {
      setAppliedCoupon(found.code);
      showToast(`Cupón ${found.code} aplicado.`);
    }
    setPendingCoupon(null);
  }, [pendingCouponCode, coupons, setAppliedCoupon, setPendingCoupon, showToast]);

  // Cálculos de carrito
  const totals = useMemo(() => {
    const detailed = cartEntries
      .map((entry) => {
        const product = products.find((p) => p.id === entry.productId || p.slug === entry.slug);
        if (!product) return null;
        return {
          ...product,
          qty: entry.qty,
          selected: entry.selected,
          lineTotal: Number((product.price * entry.qty).toFixed(2)),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const selectedItems = detailed.filter((i) => i.selected);
    const totalUnits = detailed.reduce((s, i) => s + i.qty, 0);
    const selectedUnits = selectedItems.reduce((s, i) => s + i.qty, 0);
    const subtotal = selectedItems.reduce((s, i) => s + i.lineTotal, 0);

    const activeCoupon = appliedCouponCode
      ? coupons.find((c) => c.code === appliedCouponCode.toUpperCase() && c.is_active) ?? null
      : null;

    const discount =
      activeCoupon && activeCoupon.type === 'percent' && subtotal > 0
        ? Number((subtotal * (activeCoupon.value / 100)).toFixed(2))
        : 0;

    const shipOpt = STORE_CONFIG.shippingOptions[shippingMethod];
    let shipping = 0;
    if (subtotal > 0) {
      if (shippingMethod === 'pickup') shipping = 0;
      else if (shippingMethod === 'express') shipping = shipOpt.cost;
      else {
        const hasFreeCoupon = activeCoupon?.type === 'free_shipping';
        shipping =
          hasFreeCoupon || subtotal >= STORE_CONFIG.freeShippingThreshold ? 0 : shipOpt.cost;
      }
    }

    const total = Math.max(0, Number((subtotal - discount + shipping).toFixed(2)));

    return {
      allItems: detailed,
      selectedItems,
      totalUnits,
      selectedUnits,
      subtotal,
      discount,
      shipping,
      shippingLabel: shipOpt.label,
      total,
      activeCoupon,
    };
  }, [cartEntries, products, appliedCouponCode, coupons, shippingMethod]);

  const applyCouponCode = (raw: string) => {
    const code = raw.trim().toUpperCase();
    if (!code) {
      showToast('Ingresa un código de cupón.');
      return;
    }
    const found = coupons.find((c) => c.code === code && c.is_active);
    if (!found) {
      showToast('Cupón no válido o inactivo. Prueba BELLA10, ENVIOGRATIS o NAVIDAD15.');
      return;
    }
    setAppliedCoupon(found.code);
    setCouponDraft(found.code);
    showToast(`Cupón ${found.code} (${found.label}) aplicado.`);
  };

  const validateStep2 = (): boolean => {
    if (
      !billName.trim() ||
      !billTaxId.trim() ||
      !billEmail.trim() ||
      !billPhone.trim() ||
      !billAddress.trim()
    ) {
      showToast('Completa todos los campos obligatorios de envío y facturación.');
      return false;
    }
    return true;
  };

  const goToStep = (target: 1 | 2 | 3) => {
    if (target > 1 && totals.selectedItems.length === 0) {
      showToast('Selecciona al menos un producto en el carrito.');
      return;
    }
    if (target >= 2 && !user) {
      openAuthModal({
        forCheckout: true,
        onSuccess: () => {
          setStep(2);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
      });
      return;
    }
    if (target === 3 && !validateStep2()) return;
    setStep(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCityChange = (dept: string) => {
    setBillCity(dept);
    const targetCoords = BOLIVIA_DEPT_COORDS[dept.toLowerCase()];
    if (targetCoords) {
      setCoords({ ...targetCoords });
    }
  };

  const handleAddressResolved = useCallback((resolved: string) => {
    setBillAddress(resolved);
  }, []);

  const handleCopy = async (text: string) => {
    const ok = await copyToClipboard(text);
    showToast(ok ? 'Copiado al portapapeles.' : 'Copia el dato manualmente.');
  };

  const cryptoRate = STORE_CONFIG.crypto.ratesPerUsd[cryptoCoin] ?? 1;
  const cryptoDecimals = cryptoCoin === 'USDT' || cryptoCoin === 'USDC' ? 2 : 6;
  const totalInUsd = totals.total / STORE_CONFIG.crypto.bobPerUsd;
  const cryptoAmountLabel = `${(totalInUsd * cryptoRate).toFixed(cryptoDecimals)} ${cryptoCoin}`;
  const cryptoWallet = STORE_CONFIG.crypto.wallets[cryptoCoin] ?? '';

  const handleConfirmOrder = async () => {
    if (!user) {
      openAuthModal({ forCheckout: true });
      return;
    }
    if (totals.selectedItems.length === 0) {
      showToast('Selecciona al menos un producto.');
      setStep(1);
      return;
    }
    if (!validateStep2()) {
      setStep(2);
      return;
    }

    let paymentLabel = 'Pago por QR';
    let paymentRef = qrRef.trim() || 'Confirmación automática QR';

    if (paymentMethod === 'bank') {
      paymentLabel = `Transferencia Bancaria (${STORE_CONFIG.bank.name})`;
      paymentRef = bankRef.trim() || `Cuenta ${STORE_CONFIG.bank.account}`;
    } else if (paymentMethod === 'crypto') {
      paymentLabel = `Criptomonedas — ${cryptoCoin} (${cryptoAmountLabel})`;
      paymentRef = cryptoHash.trim() || 'Pendiente de hash TxID';
    }

    try {
      const order = await createOrder.mutateAsync({
        userId: user.id,
        items: totals.selectedItems.map((i) => ({ product_id: i.id, quantity: i.qty })),
        customerName: billName,
        taxId: billTaxId,
        customerEmail: billEmail,
        customerPhone: billPhone,
        department: billCity,
        address: billAddress,
        deliveryNote: billNote,
        lat: coords.lat,
        lng: coords.lng,
        shippingMethod,
        paymentMethod,
        paymentLabel,
        paymentRef,
        couponCode: totals.activeCoupon?.code ?? null,
      });

      setConfirmedOrder(order);
      removeSelected();
      setAppliedCoupon(null);
      setCouponDraft('');
      setStep(4);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Pedido ${order.order_code} confirmado.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo procesar el pedido.');
    }
  };

  const stepWidths = ['0%', '33.33%', '66.66%', '100%'];
  const allSelected =
    totals.allItems.length > 0 && totals.allItems.every((item) => item.selected);

  return (
    <div className="py-5">
      <section className="container py-2">
        <div className="text-center mx-auto mb-4" style={{ maxWidth: 720 }}>
          <span className="bella-eyebrow mb-2">Compra por pasos</span>
          <h1 className="display-5 fw-bold mb-2">Tu Carrito y Checkout BellaSkin</h1>
          <p className="text-cocoa mb-0">
            Selecciona tus productos, marca tu calle o avenida en el mapa y paga por QR,
            transferencia o criptomonedas.
          </p>
        </div>

        {/* Stepper estilo AliExpress */}
        <div className="ali-stepper mb-4">
          <div className="ali-step-line">
            <div className="ali-step-fill" style={{ width: stepWidths[step - 1] }} />
          </div>
          {[
            { num: 1 as const, label: 'Carrito' },
            { num: 2 as const, label: 'Envío y Mapa' },
            { num: 3 as const, label: 'Pago' },
            { num: 4 as const, label: 'Confirmación' },
          ].map((node) => (
            <button
              key={node.num}
              type="button"
              className={`ali-step-node ${step === node.num ? 'is-active' : ''} ${
                node.num < step ? 'is-done' : ''
              }`}
              onClick={() => {
                if (step !== 4 && node.num !== 4) goToStep(node.num);
              }}
            >
              <span className="ali-step-circle">{node.num}</span>
              <span className="ali-step-label">{node.label}</span>
            </button>
          ))}
        </div>

        <div className="row g-4 align-items-start">
          <div className={step === 4 ? 'col-lg-12' : 'col-lg-8'}>
            {/* PASO 1: CARRITO */}
            {step === 1 && (
              <div className="wizard-step-panel card border-0 rounded-4 shadow-sm p-3 p-md-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <input
                      id="selectAllCart"
                      className="form-check-input ali-checkbox m-0"
                      type="checkbox"
                      disabled={totals.allItems.length === 0}
                      checked={allSelected}
                      onChange={(e) => toggleAll(e.target.checked)}
                    />
                    <label htmlFor="selectAllCart" className="fw-bold small mb-0">
                      Seleccionar todos ({totals.totalUnits})
                    </label>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    {totals.selectedItems.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger rounded-pill"
                        onClick={() => {
                          removeSelected();
                          showToast('Productos seleccionados eliminados.');
                        }}
                      >
                        <i className="bi bi-trash3 me-1" />
                        Eliminar seleccionados
                      </button>
                    )}
                    {totals.allItems.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary rounded-pill"
                        onClick={() => {
                          clearCart();
                          showToast('Carrito vaciado.');
                        }}
                      >
                        Vaciar todo
                      </button>
                    )}
                  </div>
                </div>

                {totals.allItems.length > 0 && (
                  <div className="ali-shipping-progress mb-3">
                    <div className="d-flex flex-wrap justify-content-between align-items-center small mb-1 gap-2">
                      {totals.subtotal >= STORE_CONFIG.freeShippingThreshold ? (
                        <span className="text-success">
                          <i className="bi bi-check-circle-fill me-1" />
                          ¡Ya desbloqueaste envío estándar GRATIS!
                        </span>
                      ) : (
                        <span>
                          Te faltan{' '}
                          <strong className="text-terracotta">
                            {formatMoney(STORE_CONFIG.freeShippingThreshold - totals.subtotal)}
                          </strong>{' '}
                          en seleccionados para envío estándar gratis
                        </span>
                      )}
                      <span className="fw-bold text-terracotta">
                        Meta: {formatMoney(STORE_CONFIG.freeShippingThreshold)}
                      </span>
                    </div>
                    <div className="progress rounded-pill" style={{ height: 8 }}>
                      <div
                        className="progress-bar bg-terracotta-bar"
                        style={{
                          width: `${Math.min(
                            100,
                            (totals.subtotal / STORE_CONFIG.freeShippingThreshold) * 100
                          ).toFixed(1)}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="ali-store-bar d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 small">
                  <span>
                    <i className="bi bi-shop-window text-terracotta me-1" />
                    <strong>Tienda Oficial BellaSkin</strong> · Fórmulas 2 en 1
                  </span>
                  <span className="text-success fw-semibold">
                    <i className="bi bi-shield-check me-1" />
                    Envío protegido
                  </span>
                </div>

                {totals.allItems.length === 0 ? (
                  <div className="text-center py-4 px-3 bg-cream-soft rounded-4 border mb-3">
                    <i className="bi bi-bag-heart fs-1 text-terracotta d-block mb-2" />
                    <p className="fw-semibold mb-1">Tu carrito está vacío</p>
                    <p className="small text-cocoa mb-3">
                      Agrega nuestra Crema Dual 2 en 1 o sus recargas para comenzar tu compra por
                      pasos.
                    </p>
                    <Link to="/productos" className="btn btn-sm btn-terracotta">
                      Explorar productos
                    </Link>
                  </div>
                ) : (
                  <div className="vstack gap-3 mb-3">
                    {totals.allItems.map((item) => (
                      <div
                        key={item.id}
                        className={`ali-cart-item ${
                          item.selected ? '' : 'is-unselected'
                        } d-flex align-items-center gap-3`}
                      >
                        <input
                          className="form-check-input ali-checkbox flex-shrink-0"
                          type="checkbox"
                          checked={item.selected}
                          aria-label={`Seleccionar ${item.name}`}
                          onChange={() => toggleItem(item.id)}
                        />
                        <img src={item.image_url} alt={item.name} className="cart-item-thumb" />
                        <div className="flex-grow-1 min-w-0">
                          <div className="d-flex justify-content-between align-items-start gap-2 min-w-0">
                            <div className="fw-bold small ali-cart-item-title">{item.name}</div>
                            <button
                              type="button"
                              className="btn btn-sm text-danger border-0 p-0 flex-shrink-0"
                              onClick={() => removeItem(item.id)}
                              aria-label={`Eliminar ${item.name}`}
                            >
                              <i className="bi bi-trash3" />
                            </button>
                          </div>
                          <div className="small text-cocoa mb-2">
                            {formatMoney(item.price)} c/u · {item.badge} ·{' '}
                            <span className="text-muted">Disp: {item.stock}</span>
                          </div>
                          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <div className="qty-stepper">
                              <button
                                type="button"
                                aria-label="Disminuir cantidad"
                                onClick={() => updateQty(item.id, -1, item.stock)}
                              >
                                −
                              </button>
                              <span>{item.qty}</span>
                              <button
                                type="button"
                                aria-label="Aumentar cantidad"
                                disabled={item.qty >= item.stock}
                                onClick={() => {
                                  const res = updateQty(item.id, 1, item.stock);
                                  if (!res.ok && res.reason) showToast(res.reason);
                                }}
                              >
                                +
                              </button>
                            </div>
                            <span className="fw-bold text-terracotta">
                              {formatMoney(item.lineTotal)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="d-flex justify-content-between align-items-center pt-2 border-top flex-wrap gap-2 ali-step1-actions">
                  <Link to="/productos" className="btn btn-sm btn-outline-terracotta">
                    <i className="bi bi-plus-circle me-1" />
                    Seguir agregando productos
                  </Link>
                  <button
                    type="button"
                    className="btn btn-terracotta"
                    disabled={totals.selectedItems.length === 0}
                    onClick={() => goToStep(2)}
                  >
                    Continuar al envío <i className="bi bi-arrow-right ms-1" />
                  </button>
                </div>
              </div>
            )}

            {/* PASO 2: ENVÍO, MAPA Y FACTURACIÓN */}
            {step === 2 && (
              <div className="wizard-step-panel card border-0 rounded-4 shadow-sm p-3 p-md-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <span className="bella-eyebrow mb-1">Paso 2 de 4</span>
                    <h2 className="h4 fw-bold mb-0">Dirección de Entrega y Facturación</h2>
                  </div>
                  <span className="badge rounded-pill text-bg-light border text-dark">
                    <i className="bi bi-lock-fill text-terracotta me-1" />
                    Sesión verificada
                  </span>
                </div>

                <div className="row g-3">
                  <div className="col-md-6">
                    <label htmlFor="billName" className="form-label small fw-semibold">
                      Nombre o Razón Social *
                    </label>
                    <input
                      id="billName"
                      type="text"
                      className="form-control"
                      placeholder="Ej. Ana María López"
                      value={billName}
                      onChange={(e) => setBillName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="billTaxId" className="form-label small fw-semibold">
                      NIT / Cédula de Identidad *
                    </label>
                    <input
                      id="billTaxId"
                      type="text"
                      className="form-control"
                      placeholder="Ej. 7845123"
                      value={billTaxId}
                      onChange={(e) => setBillTaxId(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="billEmail" className="form-label small fw-semibold">
                      Correo para Factura *
                    </label>
                    <input
                      id="billEmail"
                      type="email"
                      className="form-control"
                      placeholder="tu@correo.com"
                      value={billEmail}
                      onChange={(e) => setBillEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="billPhone" className="form-label small fw-semibold">
                      WhatsApp / Teléfono *
                    </label>
                    <input
                      id="billPhone"
                      type="tel"
                      className="form-control"
                      placeholder="+591 700 00000"
                      value={billPhone}
                      onChange={(e) => setBillPhone(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-5">
                    <label htmlFor="billCity" className="form-label small fw-semibold">
                      Departamento *
                    </label>
                    <select
                      id="billCity"
                      className="form-select"
                      value={billCity}
                      onChange={(e) => handleCityChange(e.target.value)}
                    >
                      {BOLIVIA_DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-7">
                    <label htmlFor="billAddress" className="form-label small fw-semibold">
                      Dirección escrita / Referencia *
                    </label>
                    <input
                      id="billAddress"
                      type="text"
                      className="form-control"
                      placeholder="Calle, avenida, número de casa y zona"
                      value={billAddress}
                      onChange={(e) => setBillAddress(e.target.value)}
                      required
                    />
                  </div>

                  <div className="col-12">
                    <DeliveryMap
                      coords={coords}
                      onCoordsChange={setCoords}
                      onAddressResolved={handleAddressResolved}
                    />
                  </div>

                  <div className="col-12">
                    <label htmlFor="billNote" className="form-label small fw-semibold">
                      Nota para el repartidor (opcional)
                    </label>
                    <input
                      id="billNote"
                      type="text"
                      className="form-control"
                      placeholder="Ej. Portón café, tocar timbre o entregar en recepción"
                      value={billNote}
                      onChange={(e) => setBillNote(e.target.value)}
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label small fw-semibold d-block mb-2">
                      Modalidad de envío
                    </label>
                    <div className="row g-2">
                      {[
                        {
                          key: 'standard' as const,
                          icon: 'bi-truck text-terracotta',
                          title: 'Estándar (24–48 h)',
                          sub: `${formatMoney(STORE_CONFIG.shippingOptions.standard.cost)} (Gratis desde ${formatMoney(STORE_CONFIG.freeShippingThreshold)})`,
                        },
                        {
                          key: 'express' as const,
                          icon: 'bi-lightning-charge-fill text-warning',
                          title: 'Express (Hoy 2–4 h)',
                          sub: `${formatMoney(STORE_CONFIG.shippingOptions.express.cost)} prioritario`,
                        },
                        {
                          key: 'pickup' as const,
                          icon: 'bi-shop text-success',
                          title: 'Retiro en tienda',
                          sub: `${formatMoney(0)} · Gratis`,
                        },
                      ].map((opt) => (
                        <div key={opt.key} className="col-md-4">
                          <div
                            role="button"
                            tabIndex={0}
                            className={`shipping-option-card ${
                              shippingMethod === opt.key ? 'is-selected' : ''
                            }`}
                            onClick={() => setShippingMethod(opt.key)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') setShippingMethod(opt.key);
                            }}
                          >
                            <div className="fw-bold small">
                              <i className={`bi ${opt.icon} me-1`} />
                              {opt.title}
                            </div>
                            <div className="small text-cocoa">{opt.sub}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="d-flex justify-content-between align-items-center gap-2 pt-3 mt-3 border-top checkout-step-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill"
                    onClick={() => goToStep(1)}
                  >
                    <i className="bi bi-arrow-left me-1" />
                    Volver
                  </button>
                  <button
                    type="button"
                    className="btn btn-terracotta"
                    onClick={() => goToStep(3)}
                  >
                    Continuar al pago <i className="bi bi-arrow-right ms-1" />
                  </button>
                </div>
              </div>
            )}

            {/* PASO 3: MÉTODOS DE PAGO */}
            {step === 3 && (
              <div className="wizard-step-panel card border-0 rounded-4 shadow-sm p-3 p-md-4">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                  <div>
                    <span className="bella-eyebrow mb-1">Paso 3 de 4</span>
                    <h2 className="h4 fw-bold mb-0">Forma de Pago</h2>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-terracotta"
                    onClick={() => goToStep(2)}
                  >
                    <i className="bi bi-pencil me-1" />
                    Editar envío
                  </button>
                </div>

                <div className="p-3 bg-cream-soft rounded-4 border small mb-4">
                  <div className="fw-bold text-dark mb-1">
                    <i className="bi bi-geo-alt-fill text-terracotta me-1" />
                    {billName} · {billPhone}
                  </div>
                  <div>
                    <strong>NIT/CI:</strong> {billTaxId} · <strong>Destino:</strong> {billCity},{' '}
                    {billAddress}
                  </div>
                  <div className="mt-1">
                    <a
                      href={`https://www.google.com/maps?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-terracotta fw-semibold"
                    >
                      <i className="bi bi-pin-map-fill me-1" />
                      Ver punto marcado en Google Maps
                    </a>
                  </div>
                  <div className="mt-1">
                    <span className="badge rounded-pill text-bg-warning text-dark">
                      {totals.shippingLabel}
                    </span>
                  </div>
                </div>

                <div className="row g-2 mb-3">
                  {[
                    {
                      key: 'qr' as const,
                      icon: 'bi-qr-code-scan',
                      title: 'Pago por QR',
                      sub: 'Inmediato · Sin comisión',
                    },
                    {
                      key: 'bank' as const,
                      icon: 'bi-bank',
                      title: 'Transferencia',
                      sub: 'Banco / Caja ahorros',
                    },
                    {
                      key: 'crypto' as const,
                      icon: 'bi-currency-bitcoin',
                      title: 'Criptomonedas',
                      sub: 'USDT / USDC / BTC / ETH',
                    },
                  ].map((pm) => (
                    <div key={pm.key} className="col-md-4">
                      <div
                        role="button"
                        tabIndex={0}
                        className={`payment-option-card ${
                          paymentMethod === pm.key ? 'is-selected' : ''
                        }`}
                        onClick={() => setPaymentMethod(pm.key)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') setPaymentMethod(pm.key);
                        }}
                      >
                        <i className={`bi ${pm.icon} fs-3 text-terracotta d-block mb-1`} />
                        <div className="fw-bold small">{pm.title}</div>
                        <div className="small text-cocoa">{pm.sub}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {paymentMethod === 'qr' && (
                  <div className="payment-panel mb-3">
                    <div className="row g-3 align-items-center">
                      <div className="col-sm-auto text-center">
                        <div className="qr-box">
                          <svg width="118" height="118" viewBox="0 0 120 120" aria-label="Código QR BellaSkin">
                            <rect width="120" height="120" fill="#ffffff" />
                            <rect x="10" y="10" width="32" height="32" fill="none" stroke="#2E221B" strokeWidth="6" />
                            <rect x="20" y="20" width="12" height="12" fill="#B05739" />
                            <rect x="78" y="10" width="32" height="32" fill="none" stroke="#2E221B" strokeWidth="6" />
                            <rect x="88" y="20" width="12" height="12" fill="#B05739" />
                            <rect x="10" y="78" width="32" height="32" fill="none" stroke="#2E221B" strokeWidth="6" />
                            <rect x="20" y="88" width="12" height="12" fill="#B05739" />
                            <rect x="52" y="14" width="8" height="8" fill="#2E221B" />
                            <rect x="52" y="30" width="12" height="8" fill="#2E221B" />
                            <rect x="48" y="48" width="24" height="24" rx="4" fill="#B05739" />
                            <rect x="14" y="54" width="14" height="8" fill="#2E221B" />
                            <rect x="82" y="54" width="24" height="8" fill="#2E221B" />
                            <rect x="54" y="84" width="12" height="22" fill="#2E221B" />
                            <rect x="78" y="82" width="28" height="10" fill="#2E221B" />
                            <rect x="94" y="96" width="12" height="14" fill="#B05739" />
                          </svg>
                          <div className="small fw-bold mt-2">
                            Importe: <span className="text-terracotta">{formatMoney(totals.total)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="col-sm">
                        <h3 className="h6 fw-bold mb-1">Escanea con tu app bancaria</h3>
                        <p className="small text-cocoa mb-2">
                          Compatible con cualquier billetera móvil o banco nacional. Ingresa el
                          código de comprobante si ya realizaste el pago:
                        </p>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="N° de comprobante QR (opcional)"
                          value={qrRef}
                          onChange={(e) => setQrRef(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'bank' && (
                  <div className="payment-panel mb-3">
                    <div className="row g-2 small mb-2">
                      {[
                        { label: 'Banco', val: STORE_CONFIG.bank.name },
                        { label: 'Número de cuenta', val: STORE_CONFIG.bank.account },
                        { label: 'Titular', val: STORE_CONFIG.bank.holder },
                      ].map((row) => (
                        <div key={row.label} className="col-md-4">
                          <span className="text-cocoa d-block">{row.label}</span>
                          <div className="copy-field-box">
                            <span>{row.val}</span>
                            <button
                              type="button"
                              className="btn btn-sm btn-link p-0"
                              onClick={() => void handleCopy(row.val)}
                              aria-label={`Copiar ${row.label}`}
                            >
                              <i className="bi bi-clipboard" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="N° de operación o referencia bancaria (opcional)"
                      value={bankRef}
                      onChange={(e) => setBankRef(e.target.value)}
                    />
                  </div>
                )}

                {paymentMethod === 'crypto' && (
                  <div className="payment-panel mb-3">
                    <div className="row g-2 align-items-center mb-2">
                      <div className="col-sm-5">
                        <label htmlFor="cryptoCoin" className="form-label small fw-semibold mb-1">
                          Red / Moneda
                        </label>
                        <select
                          id="cryptoCoin"
                          className="form-select form-select-sm"
                          value={cryptoCoin}
                          onChange={(e) =>
                            setCryptoCoin(e.target.value as 'USDT' | 'USDC' | 'BTC' | 'ETH')
                          }
                        >
                          <option value="USDT">USDT (TRC20 / BEP20)</option>
                          <option value="USDC">USDC (Polygon / Base)</option>
                          <option value="BTC">Bitcoin (BTC)</option>
                          <option value="ETH">Ethereum (ETH)</option>
                        </select>
                      </div>
                      <div className="col-sm-7">
                        <span className="small text-cocoa d-block mb-1">
                          Equivalente exacto a transferir:
                        </span>
                        <span className="badge rounded-pill text-bg-dark fs-6 px-3 py-2">
                          {cryptoAmountLabel}
                        </span>
                      </div>
                    </div>
                    <div className="copy-field-box mb-2">
                      <span>{cryptoWallet}</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-link p-0"
                        onClick={() => void handleCopy(cryptoWallet)}
                        aria-label="Copiar wallet"
                      >
                        <i className="bi bi-clipboard" />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Hash de transacción TxID (opcional)"
                      value={cryptoHash}
                      onChange={(e) => setCryptoHash(e.target.value)}
                    />
                  </div>
                )}

                <div className="d-flex justify-content-between align-items-center gap-2 pt-3 border-top checkout-step-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill"
                    onClick={() => goToStep(2)}
                  >
                    <i className="bi bi-arrow-left me-1" />
                    Volver
                  </button>
                  <button
                    type="button"
                    disabled={createOrder.isPending}
                    className="btn btn-terracotta btn-lg"
                    onClick={() => void handleConfirmOrder()}
                  >
                    <i className="bi bi-bag-check-fill me-2" />
                    {createOrder.isPending ? 'Procesando...' : 'Confirmar y pagar'}
                  </button>
                </div>
              </div>
            )}

            {/* PASO 4: CONFIRMACIÓN Y FACTURA */}
            {step === 4 && confirmedOrder && (
              <div className="wizard-step-panel card border-0 rounded-4 shadow-sm p-4 p-md-5">
                <div className="text-center mb-4">
                  <div className="success-burst-icon mx-auto mb-3">
                    <i className="bi bi-check-lg" />
                  </div>
                  <span className="bella-eyebrow mb-2">Paso 4 · Pedido Confirmado</span>
                  <h2 className="h2 fw-bold mb-1">
                    ¡Gracias por tu compra, {confirmedOrder.customer_name}!
                  </h2>
                  <p className="small text-cocoa mb-0">
                    Orden <strong>{confirmedOrder.order_code}</strong> registrada con éxito. Aquí
                    tienes el seguimiento y tu factura final.
                  </p>
                </div>

                <div className="ali-order-tracker mb-4">
                  <div className="tracker-stage is-done">
                    <i className="bi bi-bag-check-fill" />
                    <div>Confirmado</div>
                  </div>
                  <div className="tracker-stage">
                    <i className="bi bi-box-seam-fill" />
                    <div>Preparando</div>
                  </div>
                  <div className="tracker-stage">
                    <i className="bi bi-truck" />
                    <div>En camino</div>
                  </div>
                  <div className="tracker-stage">
                    <i className="bi bi-house-heart-fill" />
                    <div>Entregado</div>
                  </div>
                </div>

                <div
                  className="border rounded-4 p-3 p-md-4 bg-white mb-4"
                  dangerouslySetInnerHTML={{ __html: buildOrderInvoiceHtml(confirmedOrder) }}
                />

                <div className="d-flex flex-wrap justify-content-center gap-3">
                  <button
                    type="button"
                    className="btn btn-terracotta"
                    onClick={() => setInvoiceOrder(confirmedOrder)}
                  >
                    <i className="bi bi-printer me-2" />
                    Imprimir / Guardar PDF
                  </button>
                  <Link to="/mis-pedidos" className="btn btn-outline-terracotta">
                    <i className="bi bi-box-seam me-2" />
                    Ver en Mis pedidos
                  </Link>
                  <a
                    href={`https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
                      `Hola BellaSkin, acabo de confirmar mi pedido ${confirmedOrder.order_code} por ${formatMoney(
                        confirmedOrder.total
                      )} (${confirmedOrder.payment_label}).`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline-terracotta"
                  >
                    <i className="bi bi-whatsapp me-2" />
                    Enviar comprobante por WhatsApp
                  </a>
                  <Link to="/productos" className="btn btn-outline-secondary rounded-pill px-4">
                    Seguir comprando
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* RESUMEN LATERAL STICKY */}
          {step < 4 && (
            <div className="col-lg-4">
              <div className="card border-0 rounded-4 shadow-sm p-4 ali-summary-sticky">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h2 className="h5 fw-bold mb-0">Resumen del Pedido</h2>
                  <span className="badge rounded-pill text-bg-warning text-dark">
                    {totals.selectedUnits} selec.
                  </span>
                </div>

                <div className="d-flex flex-wrap gap-2 mb-3 pb-3 border-bottom">
                  {totals.selectedItems.length === 0 ? (
                    <span className="small text-cocoa">
                      Marca al menos un producto para continuar.
                    </span>
                  ) : (
                    totals.selectedItems.map((item) => (
                      <div key={item.id} className="ali-thumb-chip" title={item.name}>
                        <img src={item.image_url} alt={item.name} />
                        <span className="ali-thumb-qty">×{item.qty}</span>
                      </div>
                    ))
                  )}
                </div>

                {/* Cupones */}
                <div className="mb-3">
                  <label htmlFor="couponInput" className="form-label small fw-semibold mb-1">
                    Cupón promocional
                  </label>
                  <div className="input-group input-group-sm mb-2">
                    <input
                      id="couponInput"
                      type="text"
                      className="form-control"
                      placeholder="BELLA10, ENVIOGRATIS, NAVIDAD15"
                      value={couponInput}
                      onChange={(e) => setCouponDraft(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-terracotta"
                      onClick={() => applyCouponCode(couponInput)}
                    >
                      Aplicar
                    </button>
                  </div>
                  <div className="d-flex flex-wrap gap-1 mb-2">
                    {coupons.slice(0, 4).map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        className="coupon-quick-chip"
                        onClick={() => applyCouponCode(c.code)}
                      >
                        {c.code}
                      </button>
                    ))}
                  </div>
                  {totals.activeCoupon && (
                    <div className="badge rounded-pill text-bg-success d-inline-flex align-items-center gap-2">
                      <span>
                        {totals.activeCoupon.code} ({totals.activeCoupon.label})
                      </span>
                      <button
                        type="button"
                        className="btn-close btn-close-white"
                        style={{ fontSize: '0.6rem' }}
                        aria-label="Quitar cupón"
                        onClick={() => {
                          setAppliedCoupon(null);
                          setCouponDraft('');
                        }}
                      />
                    </div>
                  )}
                </div>

                <div className="vstack gap-2 small pb-3 mb-3 border-bottom">
                  <div className="d-flex justify-content-between">
                    <span className="text-cocoa">Subtotal</span>
                    <span className="fw-semibold">{formatMoney(totals.subtotal)}</span>
                  </div>
                  {totals.discount > 0 && (
                    <div className="d-flex justify-content-between text-success">
                      <span>Descuento cupón</span>
                      <span className="fw-semibold">-{formatMoney(totals.discount)}</span>
                    </div>
                  )}
                  <div className="d-flex justify-content-between">
                    <span className="text-cocoa">{totals.shippingLabel}</span>
                    <span className="fw-semibold">
                      {totals.subtotal === 0
                        ? formatMoney(0)
                        : totals.shipping === 0
                          ? '¡Gratis!'
                          : formatMoney(totals.shipping)}
                    </span>
                  </div>
                </div>

                <div className="d-flex justify-content-between align-items-baseline mb-3">
                  <span className="fw-bold fs-5">Total a pagar</span>
                  <span className="fw-bold fs-3 text-terracotta">{formatMoney(totals.total)}</span>
                </div>

                <button
                  type="button"
                  disabled={totals.selectedUnits === 0 || createOrder.isPending}
                  className="btn btn-terracotta w-100 py-2 mb-3"
                  onClick={() => {
                    if (step === 1) goToStep(2);
                    else if (step === 2) goToStep(3);
                    else if (step === 3) void handleConfirmOrder();
                  }}
                >
                  {step === 1 && (
                    <>
                      Continuar al envío ({totals.selectedUnits}){' '}
                      <i className="bi bi-arrow-right ms-1" />
                    </>
                  )}
                  {step === 2 && (
                    <>
                      Continuar al pago <i className="bi bi-arrow-right ms-1" />
                    </>
                  )}
                  {step === 3 && (
                    <>
                      <i className="bi bi-bag-check-fill me-2" />
                      {createOrder.isPending ? 'Procesando...' : 'Confirmar y pagar ahora'}
                    </>
                  )}
                </button>

                <div className="ali-protection-box small text-cocoa">
                  <div className="fw-bold text-dark mb-1">
                    <i className="bi bi-shield-check text-terracotta me-1" />
                    Compra Protegida BellaSkin
                  </div>
                  Envase sellado de fábrica, fórmulas frescas con aceite de jojoba, coco, manteca
                  de karité y vitamina E, y soporte por WhatsApp.
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  );
}
