import { useMemo, useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { CatalogExportModal } from '@/features/products/CatalogExportModal';
import { useProducts } from '@/hooks/useProducts';
import { formatMoney } from '@/lib/formatters';
import { useCartStore } from '@/stores/useCartStore';
import { useToastStore } from '@/stores/useToastStore';
import type { Product, ProductCategory } from '@/types/database';

const CATEGORIES: Array<{ value: 'all' | ProductCategory; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'estrella', label: '2 en 1 Estrella' },
  { value: 'recargas', label: 'Recargas' },
  { value: 'complementos', label: 'Complementos' },
];

export function ProductsPage() {
  const { data: products = [], isLoading, error } = useProducts();
  const addProduct = useCartStore((s) => s.addProduct);
  const showToast = useToastStore((s) => s.showToast);

  const [category, setCategory] = useState<'all' | ProductCategory>('all');
  const [search, setSearch] = useState('');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = category === 'all' || p.category === category;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.short_desc.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q));
      return matchCat && matchQuery;
    });
  }, [products, category, search]);

  const handleAdd = (product: Product) => {
    const res = addProduct(product);
    showToast(res.ok ? `"${product.name}" añadido al carrito.` : res.reason ?? 'Sin stock.');
  };

  return (
    <div className="py-5">
      <div className="container py-2">
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-end gap-3 mb-4">
          <div>
            <span className="bella-eyebrow mb-2">Catálogo BellaSkin</span>
            <h1 className="display-6 fw-bold mb-1">Nuestros Productos</h1>
            <p className="text-cocoa mb-0">
              Fórmulas pensadas para combatir la resequedad facial con envases responsables.
            </p>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <div className="d-flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className={`filter-pill ${category === c.value ? 'active' : ''}`}
                  onClick={() => setCategory(c.value)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-outline-terracotta btn-sm px-3 ms-sm-2"
              onClick={() => setExportOpen(true)}
            >
              <i className="bi bi-file-earmark-arrow-down me-1" />
              Exportar Catálogo
            </button>
          </div>
        </div>

        {/* Mejora: Buscador rápido en tiempo real */}
        <div className="mb-4" style={{ maxWidth: 420 }}>
          <div className="input-group">
            <span className="input-group-text bg-white border-end-0">
              <i className="bi bi-search text-cocoa" />
            </span>
            <input
              type="search"
              className="form-control border-start-0"
              placeholder="Buscar por nombre o ingrediente (jojoba, coco, karité, vitamina E)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="row g-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="col-md-6 col-lg-4">
                <div className="product-card p-4 placeholder-glow">
                  <div
                    className="placeholder w-100 rounded-3 mb-3"
                    style={{ height: 210 }}
                  />
                  <span className="placeholder col-8 mb-2" />
                  <span className="placeholder col-12 mb-3" />
                  <span className="placeholder col-5" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="alert alert-danger rounded-4">
            <i className="bi bi-exclamation-triangle-fill me-2" />
            No se pudo cargar el catálogo: {error.message}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bella-card p-5 text-center">
            <i className="bi bi-search fs-1 text-terracotta d-block mb-2" />
            <p className="fw-bold mb-1">No encontramos productos con ese criterio</p>
            <button
              type="button"
              className="btn btn-sm btn-outline-terracotta mt-2"
              onClick={() => {
                setCategory('all');
                setSearch('');
              }}
            >
              Ver todo el catálogo
            </button>
          </div>
        ) : (
          <div className="row g-4">
            {filtered.map((product) => {
              const outOfStock = product.stock <= 0;
              return (
                <div key={product.id} className="col-md-6 col-lg-4">
                  <article className="product-card">
                    <div className="product-img-wrap">
                      <img src={product.image_url} alt={product.name} loading="lazy" />
                      <span className="product-badge-top">{product.badge}</span>
                    </div>
                    <div className="p-4 d-flex flex-column flex-grow-1">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <div className="d-flex flex-wrap gap-1">
                          {product.tags.map((tag) => (
                            <span key={tag} className="product-tag">
                              {tag}
                            </span>
                          ))}
                        </div>
                        {outOfStock ? (
                          <span className="stock-pill stock-pill--out">Agotado</span>
                        ) : product.stock <= 5 ? (
                          <span className="stock-pill stock-pill--low">
                            ¡Últimas {product.stock}!
                          </span>
                        ) : (
                          <span className="stock-pill stock-pill--ok">Stock: {product.stock}</span>
                        )}
                      </div>

                      <h2 className="h5 fw-bold mb-2">{product.name}</h2>
                      <p className="small text-cocoa mb-3 flex-grow-1">{product.short_desc}</p>

                      <div className="d-flex justify-content-between align-items-center pt-3 border-top gap-2">
                        <span className="product-price mb-0">{formatMoney(product.price)}</span>
                        <div className="d-flex gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-terracotta px-3"
                            onClick={() => setQuickViewProduct(product)}
                          >
                            Detalles
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-terracotta px-3"
                            disabled={outOfStock}
                            onClick={() => handleAdd(product)}
                          >
                            <i className="bi bi-bag-plus me-1" />
                            {outOfStock ? 'Agotado' : 'Añadir'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Vista Rápida de Producto */}
      <Modal
        open={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
        size="lg"
        ariaLabel={quickViewProduct?.name ?? 'Detalle del producto'}
      >
        {quickViewProduct && (
          <div className="row g-0">
            <div className="col-md-5 bg-cream">
              <img
                src={quickViewProduct.image_url}
                alt={quickViewProduct.name}
                className="w-100 h-100 object-fit-cover"
                style={{ minHeight: 260 }}
              />
            </div>
            <div className="col-md-7 p-4 d-flex flex-column">
              <div className="d-flex justify-content-between align-items-start mb-2">
                <span className="badge rounded-pill text-bg-warning text-dark">
                  {quickViewProduct.badge}
                </span>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setQuickViewProduct(null)}
                  aria-label="Cerrar"
                />
              </div>
              <h2 className="h4 fw-bold mb-2">{quickViewProduct.name}</h2>
              <p className="text-cocoa small mb-3">{quickViewProduct.short_desc}</p>
              <div className="small text-cocoa mb-3">
                <div className="fw-bold mb-1 text-dark">Beneficios destacados:</div>
                <ul className="ps-3 mb-0">
                  {quickViewProduct.benefits.map((b) => (
                    <li key={b} className="mb-1">
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-auto d-flex justify-content-between align-items-center pt-3 border-top">
                <span className="product-price mb-0">{formatMoney(quickViewProduct.price)}</span>
                <button
                  type="button"
                  className="btn btn-terracotta"
                  disabled={quickViewProduct.stock <= 0}
                  onClick={() => {
                    handleAdd(quickViewProduct);
                    setQuickViewProduct(null);
                  }}
                >
                  <i className="bi bi-bag-plus me-2" />
                  {quickViewProduct.stock <= 0 ? 'Agotado' : 'Añadir al carrito'}
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <CatalogExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        allProducts={products}
        activeCategory={category}
      />
    </div>
  );
}
