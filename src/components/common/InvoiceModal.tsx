import { Modal } from '@/components/common/Modal';
import { buildOrderInvoiceHtml, printHtmlDocument } from '@/lib/formatters';
import type { Order } from '@/types/database';

interface InvoiceModalProps {
  order: Order | null;
  onClose: () => void;
}

export function InvoiceModal({ order, onClose }: InvoiceModalProps) {
  const html = order ? buildOrderInvoiceHtml(order) : '';

  return (
    <Modal open={Boolean(order)} onClose={onClose} size="lg" ariaLabel="Factura digital BellaSkin">
      <div className="d-flex justify-content-between align-items-center px-4 py-3 border-bottom bg-cream-soft">
        <div>
          <span className="small text-terracotta fw-bold text-uppercase">Comprobante de Compra</span>
          <h3 className="h4 fw-bold mb-0">Factura Final BellaSkin</h3>
        </div>
        <button type="button" className="btn-close" onClick={onClose} aria-label="Cerrar" />
      </div>

      <div
        className="p-4 bella-modal-body-scroll"
        dangerouslySetInnerHTML={{ __html: html }}
      />

      <div className="px-4 py-3 bg-cream-soft border-top d-flex justify-content-end gap-2">
        <button
          type="button"
          className="btn btn-outline-terracotta"
          onClick={() => void printHtmlDocument(html)}
        >
          <i className="bi bi-printer me-2" />
          Imprimir / Guardar PDF
        </button>
        <button type="button" className="btn btn-terracotta" onClick={onClose}>
          Listo
        </button>
      </div>
    </Modal>
  );
}
