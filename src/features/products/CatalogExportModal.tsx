import { useMemo, useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { exportCatalogExcelXlsx } from '@/lib/exportExcel';
import {
  buildCatalogHtmlBody,
  printHtmlDocument,
  toBase64DataUrl,
  triggerFileDownload,
} from '@/lib/formatters';
import { useToastStore } from '@/stores/useToastStore';
import type { Product, ProductCategory } from '@/types/database';

interface CatalogExportModalProps {
  open: boolean;
  onClose: () => void;
  allProducts: Product[];
  activeCategory: 'all' | ProductCategory;
}

export function CatalogExportModal({
  open,
  onClose,
  allProducts,
  activeCategory,
}: CatalogExportModalProps) {
  const [scope, setScope] = useState<'all' | 'active'>('all');
  const [includePrices, setIncludePrices] = useState(true);
  const [includeBenefits, setIncludeBenefits] = useState(true);
  const [exportingHtml, setExportingHtml] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const showToast = useToastStore((s) => s.showToast);

  const exportProducts = useMemo(() => {
    if (scope === 'active' && activeCategory !== 'all') {
      return allProducts.filter((p) => p.category === activeCategory);
    }
    return allProducts;
  }, [allProducts, scope, activeCategory]);

  const previewHtml = useMemo(
    () => buildCatalogHtmlBody(exportProducts, { includePrices, includeBenefits }),
    [exportProducts, includePrices, includeBenefits]
  );

  const handleExportPdf = () => {
    void printHtmlDocument(previewHtml);
  };

  const handleExportHtml = async () => {
    setExportingHtml(true);
    const paths = ['/favicon.svg', ...exportProducts.map((p) => p.image_url)];
    const imageMap: Record<string, string> = {};
    let embeddedCount = 0;

    await Promise.all(
      paths.map(async (path) => {
        const dataUrl = await toBase64DataUrl(path);
        if (dataUrl) {
          imageMap[path] = dataUrl;
          embeddedCount += 1;
        }
      })
    );

    const innerHtml = buildCatalogHtmlBody(exportProducts, {
      includePrices,
      includeBenefits,
      imageMap,
    });

    const standaloneDoc = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Catálogo Oficial BellaSkin</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <style>
    body { background: #FAF4EA; color: #2E221B; font-family: system-ui, -apple-system, sans-serif; padding: 24px; }
    .catalog-wrap { max-width: 1020px; margin: 0 auto; background: #FFFFFF; border: 1px solid #EADFD2; border-radius: 18px; padding: 28px; }
    .font-serif { font-family: Georgia, serif; }
    .text-terracotta { color: #B05739; }
    .text-cocoa { color: #665449; }
    .catalog-sheet-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; padding-bottom: 1rem; margin-bottom: 1.25rem; border-bottom: 2px solid #EADFD2; }
    .catalog-export-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .catalog-export-card { display: flex; gap: 0.9rem; padding: 0.9rem; background: #FDF9F3; border: 1px solid #EADFD2; border-radius: 14px; break-inside: avoid; }
    .catalog-export-img { width: 118px; height: 118px; border-radius: 10px; object-fit: cover; border: 1px solid #EADFD2; flex-shrink: 0; }
    .product-tag { font-size: 0.72rem; font-weight: 600; background: #FAF4EA; color: #665449; border: 1px solid #EADFD2; border-radius: 999px; padding: 0.15rem 0.55rem; }
    @media (max-width: 767px) { .catalog-export-grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body><div class="catalog-wrap">${innerHtml}</div></body>
</html>`;

    triggerFileDownload(standaloneDoc, 'Catalogo-BellaSkin.html', 'text/html;charset=utf-8');
    setExportingHtml(false);
    showToast(
      embeddedCount > 0
        ? 'Catálogo visual HTML con fotos embebidas descargado.'
        : 'Catálogo HTML descargado.'
    );
  };

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      await exportCatalogExcelXlsx(exportProducts, { includePrices, includeBenefits });
      showToast('Catálogo Excel (.xlsx) con fotos y formato BellaSkin descargado.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo generar el Excel.');
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="xl" ariaLabel="Exportar Catálogo BellaSkin">
      <div className="d-flex justify-content-between align-items-center px-4 py-3 border-bottom bg-cream-soft">
        <div>
          <span className="small text-terracotta fw-bold text-uppercase">
            Lookbook &amp; Lista de Productos
          </span>
          <h2 className="h4 fw-bold mb-0">Exportar Catálogo BellaSkin</h2>
        </div>
        <button type="button" className="btn-close" onClick={onClose} aria-label="Cerrar" />
      </div>

      <div className="p-3 p-md-4 bg-cream bella-modal-body-scroll">
        <div className="bella-card p-3 mb-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex flex-wrap align-items-center gap-3">
            <div className="d-flex align-items-center gap-2">
              <label htmlFor="exportScope" className="small fw-bold mb-0">
                Incluir:
              </label>
              <select
                id="exportScope"
                className="form-select form-select-sm"
                style={{ width: 'auto' }}
                value={scope}
                onChange={(e) => setScope(e.target.value as 'all' | 'active')}
              >
                <option value="all">Todo el catálogo</option>
                <option value="active">Solo categoría activa</option>
              </select>
            </div>
            <div className="form-check form-check-inline m-0">
              <input
                className="form-check-input"
                type="checkbox"
                id="expPrices"
                checked={includePrices}
                onChange={(e) => setIncludePrices(e.target.checked)}
              />
              <label className="form-check-label small fw-semibold" htmlFor="expPrices">
                Mostrar precios
              </label>
            </div>
            <div className="form-check form-check-inline m-0">
              <input
                className="form-check-input"
                type="checkbox"
                id="expBenefits"
                checked={includeBenefits}
                onChange={(e) => setIncludeBenefits(e.target.checked)}
              />
              <label className="form-check-label small fw-semibold" htmlFor="expBenefits">
                Incluir beneficios
              </label>
            </div>
          </div>
          <span className="small text-cocoa">
            <i className="bi bi-images text-terracotta me-1" />
            Vista previa lista para imprimir o descargar
          </span>
        </div>

        <div
          className="bg-white rounded-4 p-3 p-md-4 border"
          dangerouslySetInnerHTML={{ __html: previewHtml }}
        />
      </div>

      <div className="px-4 py-3 bg-cream-soft border-top d-flex flex-wrap justify-content-between gap-2 catalog-export-footer">
        <div className="d-flex flex-wrap gap-2 catalog-export-actions">
          <button type="button" className="btn btn-terracotta" onClick={handleExportPdf}>
            <i className="bi bi-filetype-pdf me-2" />
            <span className="d-none d-lg-inline">Guardar PDF / Imprimir (con fotos)</span>
            <span className="d-lg-none">Guardar PDF</span>
          </button>
          <button
            type="button"
            className="btn btn-outline-terracotta"
            disabled={exportingExcel}
            onClick={() => void handleExportExcel()}
          >
            <i className="bi bi-file-earmark-excel me-2" />
            <span className="d-none d-lg-inline">
              {exportingExcel ? 'Generando Excel...' : 'Descargar Excel (.xlsx)'}
            </span>
            <span className="d-lg-none">
              {exportingExcel ? 'Generando...' : 'Excel (.xlsx)'}
            </span>
          </button>
          <button
            type="button"
            className="btn btn-outline-terracotta"
            disabled={exportingHtml}
            onClick={() => void handleExportHtml()}
          >
            <i className="bi bi-filetype-html me-2" />
            <span className="d-none d-lg-inline">
              {exportingHtml ? 'Generando...' : 'Descargar Catálogo (.html)'}
            </span>
            <span className="d-lg-none">{exportingHtml ? 'Generando...' : 'HTML'}</span>
          </button>
        </div>
        <button
          type="button"
          className="btn btn-outline-secondary rounded-pill px-4 catalog-export-close"
          onClick={onClose}
        >
          Cerrar
        </button>
      </div>
    </Modal>
  );
}
