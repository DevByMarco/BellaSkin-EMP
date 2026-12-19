import { STORE_CONFIG } from '@/lib/config';
import type { Order, Product } from '@/types/database';

export function formatMoney(value: number): string {
  return `${STORE_CONFIG.currencySymbol}${Number(value || 0).toFixed(2)}`;
}

export function formatOrderDate(isoString: string): string {
  try {
    return new Date(isoString).toLocaleString('es-ES', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return isoString;
  }
}

export function getInitials(name: string): string {
  const parts = String(name || 'U').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback abajo
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(area);
  return ok;
}

export async function printHtmlDocument(html: string): Promise<void> {
  const printRoot = document.getElementById('printRoot');
  if (!printRoot) {
    window.print();
    return;
  }
  printRoot.innerHTML = html;

  const imgs = Array.from(printRoot.querySelectorAll('img'));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            resolve();
            return;
          }
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          setTimeout(done, 2000);
        })
    )
  );

  document.body.classList.add('printing-document');
  window.addEventListener(
    'afterprint',
    () => {
      document.body.classList.remove('printing-document');
      printRoot.innerHTML = '';
    },
    { once: true }
  );

  requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
}

export function buildOrderInvoiceHtml(order: Order): string {
  const mapsUrl =
    order.lat != null && order.lng != null
      ? `https://www.google.com/maps?q=${order.lat.toFixed(6)},${order.lng.toFixed(6)}`
      : null;

  return `
    <div class="d-flex flex-column flex-sm-row justify-content-between gap-3 pb-3 mb-3 border-bottom">
      <div>
        <div class="fw-bold fs-5 font-serif">Bella<span class="text-terracotta">Skin</span></div>
        <div class="small text-cocoa">Cuidado facial 2 en 1 recargable</div>
        <div class="small text-cocoa">${escapeHtml(STORE_CONFIG.email)}</div>
      </div>
      <div class="text-sm-end">
        <div class="fw-bold text-terracotta">Pedido / Factura: ${escapeHtml(order.order_code)}</div>
        <div class="small text-cocoa">Fecha: ${escapeHtml(formatOrderDate(order.created_at))}</div>
        <span class="badge rounded-pill text-bg-success mt-1">Comprobante Oficial</span>
      </div>
    </div>

    <div class="row g-3 mb-4 small">
      <div class="col-sm-6">
        <div class="p-3 bg-cream-soft rounded-3 border h-100">
          <div class="fw-bold mb-1">Datos de Facturación</div>
          <div><strong>Cliente:</strong> ${escapeHtml(order.customer_name)}</div>
          <div><strong>NIT / CI:</strong> ${escapeHtml(order.tax_id)}</div>
          <div><strong>Correo:</strong> ${escapeHtml(order.customer_email)}</div>
          <div><strong>Teléfono:</strong> ${escapeHtml(order.customer_phone)}</div>
        </div>
      </div>
      <div class="col-sm-6">
        <div class="p-3 bg-cream-soft rounded-3 border h-100">
          <div class="fw-bold mb-1">Entrega y Forma de Pago</div>
          <div><strong>Destino:</strong> ${escapeHtml(order.department)}, ${escapeHtml(order.address)}</div>
          ${
            mapsUrl
              ? `<div><strong>Ubicación mapa:</strong> <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer">Ver punto exacto en Google Maps</a></div>`
              : ''
          }
          ${order.delivery_note ? `<div><strong>Nota:</strong> ${escapeHtml(order.delivery_note)}</div>` : ''}
          <div><strong>Modalidad:</strong> ${escapeHtml(order.shipping_label)}</div>
          <div><strong>Pago:</strong> ${escapeHtml(order.payment_label)} ${order.payment_ref ? `(${escapeHtml(order.payment_ref)})` : ''}</div>
        </div>
      </div>
    </div>

    <div class="table-responsive mb-3">
      <table class="table table-sm align-middle mb-0">
        <thead class="table-light">
          <tr>
            <th>Producto</th>
            <th class="text-center">Cant.</th>
            <th class="text-end">Unitario</th>
            <th class="text-end">Importe</th>
          </tr>
        </thead>
        <tbody>
          ${order.items
            .map(
              (item) => `
            <tr>
              <td>${escapeHtml(item.product_name)}</td>
              <td class="text-center">${item.quantity}</td>
              <td class="text-end">${formatMoney(item.unit_price)}</td>
              <td class="text-end fw-semibold">${formatMoney(item.line_total)}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    </div>

    <div class="bg-cream-soft rounded-3 p-3 border small">
      <div class="d-flex justify-content-between mb-1">
        <span>Subtotal</span>
        <span>${formatMoney(order.subtotal)}</span>
      </div>
      ${
        order.discount > 0
          ? `<div class="d-flex justify-content-between mb-1 text-success">
              <span>Descuento ${order.coupon_code ? `(${escapeHtml(order.coupon_code)})` : ''}</span>
              <span>-${formatMoney(order.discount)}</span>
            </div>`
          : ''
      }
      <div class="d-flex justify-content-between mb-2">
        <span>${escapeHtml(order.shipping_label)}</span>
        <span>${order.shipping_cost === 0 ? 'Gratis' : formatMoney(order.shipping_cost)}</span>
      </div>
      <div class="d-flex justify-content-between fw-bold fs-5 border-top pt-2">
        <span>Total Facturado</span>
        <span class="text-terracotta">${formatMoney(order.total)}</span>
      </div>
    </div>
    <p class="small text-cocoa mt-3 mb-0">
      Recuerda realizar una prueba de parche en el antebrazo antes del primer uso.
    </p>
  `;
}

export async function toBase64DataUrl(assetPath: string): Promise<string | null> {
  try {
    const res = await fetch(assetPath);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildCatalogHtmlBody(
  products: Product[],
  options: { includePrices: boolean; includeBenefits: boolean; imageMap?: Record<string, string> }
): string {
  const { includePrices, includeBenefits, imageMap = {} } = options;
  const today = new Date().toLocaleDateString('es-ES', { dateStyle: 'long' });
  const logoSrc = imageMap['/favicon.svg'] || '/favicon.svg';

  const cardsHtml = products
    .map((p) => {
      const imgSrc = imageMap[p.image_url] || p.image_url;
      const tagsHtml = (p.tags || [])
        .map((t) => `<span class="product-tag">${escapeHtml(t)}</span>`)
        .join('');
      const benefitsHtml = includeBenefits
        ? `<ul class="ps-3 mb-0 mt-2 small text-cocoa">
            ${(p.benefits || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
          </ul>`
        : '';

      return `
        <article class="catalog-export-card">
          <img src="${imgSrc}" alt="${escapeHtml(p.name)}" class="catalog-export-img" />
          <div class="flex-grow-1 min-w-0">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
              <span class="badge rounded-pill text-bg-warning text-dark">${escapeHtml(p.badge)}</span>
              ${includePrices ? `<span class="fw-bold text-terracotta fs-6 text-nowrap flex-shrink-0">${formatMoney(p.price)}</span>` : ''}
            </div>
            <h4 class="h6 fw-bold mb-1 font-serif">${escapeHtml(p.name)}</h4>
            <p class="small text-cocoa mb-2">${escapeHtml(p.short_desc)}</p>
            <div class="d-flex flex-wrap gap-1">${tagsHtml}</div>
            ${benefitsHtml}
          </div>
        </article>
      `;
    })
    .join('');

  return `
    <div class="catalog-sheet-header">
      <div class="d-flex align-items-center gap-3">
        <img src="${logoSrc}" alt="BellaSkin" width="44" height="44" />
        <div>
          <div class="fs-4 fw-bold font-serif">Bella<span class="text-terracotta">Skin</span> · Catálogo Oficial</div>
          <div class="small text-cocoa">Una crema. Dos cuidados. Cero envases de más.</div>
        </div>
      </div>
      <div class="text-sm-end small text-cocoa">
        <div><strong>WhatsApp:</strong> +${STORE_CONFIG.whatsappNumber}</div>
        <div><strong>Correo:</strong> ${STORE_CONFIG.email}</div>
        <div>Actualizado: ${escapeHtml(today)}</div>
      </div>
    </div>

    <div class="catalog-export-grid">${cardsHtml}</div>

    <div class="catalog-sheet-footer mt-3 pt-2 border-top d-flex flex-wrap justify-content-between gap-2 small text-cocoa">
      <span>Haz una prueba de parche antes de usar.</span>
      <span>Pagos aceptados: QR · Transferencia Bancaria · Criptomonedas</span>
    </div>
  `;
}
