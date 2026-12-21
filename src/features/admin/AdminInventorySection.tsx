import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  useAdjustStock,
  useDeleteProduct,
  useResetDemoProducts,
  useUploadProductImage,
  useUpsertProduct,
} from '@/hooks/useProducts';
import { STUDIO_IMAGE_OPTIONS } from '@/lib/config';
import { formatMoney } from '@/lib/formatters';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useToastStore } from '@/stores/useToastStore';
import type { Product, ProductCategory } from '@/types/database';

interface AdminInventorySectionProps {
  products: Product[];
}

export function AdminInventorySection({ products }: AdminInventorySectionProps) {
  const upsertProduct = useUpsertProduct();
  const adjustStock = useAdjustStock();
  const deleteProduct = useDeleteProduct();
  const resetDemo = useResetDemoProducts();
  const uploadImage = useUploadProductImage();
  const showToast = useToastStore((s) => s.showToast);

  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('estrella');
  const [badge, setBadge] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [tags, setTags] = useState('');
  const [studioImg, setStudioImg] = useState(STUDIO_IMAGE_OPTIONS[0].value);
  const [customImg, setCustomImg] = useState('');
  const [shortDesc, setShortDesc] = useState('');

  const resetForm = () => {
    setEditId(null);
    setName('');
    setCategory('estrella');
    setBadge('');
    setPrice('');
    setStock('');
    setTags('');
    setStudioImg(STUDIO_IMAGE_OPTIONS[0].value);
    setCustomImg('');
    setShortDesc('');
  };

  const handleEdit = (p: Product) => {
    setEditId(p.id);
    setName(p.name);
    setCategory(p.category);
    setBadge(p.badge);
    setPrice(String(p.price));
    setStock(String(p.stock));
    setTags(p.tags.join(', '));
    setShortDesc(p.short_desc);
    if (STUDIO_IMAGE_OPTIONS.some((opt) => opt.value === p.image_url)) {
      setStudioImg(p.image_url);
      setCustomImg('');
    } else {
      setCustomImg(p.image_url);
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const publicUrl = await uploadImage.mutateAsync(file);
      setCustomImg(publicUrl);
      showToast(
        isSupabaseConfigured
          ? 'Imagen subida a Supabase Storage.'
          : 'Imagen cargada en vista previa local.'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo subir la imagen.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !badge.trim() || !price || !shortDesc.trim()) {
      showToast('Completa los campos obligatorios del producto.');
      return;
    }

    try {
      await upsertProduct.mutateAsync({
        id: editId ?? undefined,
        name,
        category,
        badge,
        price: Number(price),
        stock: Number(stock || 0),
        image_url: customImg.trim() || studioImg,
        tags: tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        short_desc: shortDesc,
      });
      showToast(editId ? `Producto "${name}" actualizado.` : `Producto "${name}" agregado.`);
      resetForm();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al guardar el producto.');
    }
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`¿Eliminar "${p.name}" del inventario?`)) return;
    try {
      await deleteProduct.mutateAsync(p.id);
      showToast('Producto eliminado del inventario.');
      if (editId === p.id) resetForm();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al eliminar producto.');
    }
  };

  return (
    <section>
      <div className="row g-4 align-items-start">
        <div className="col-lg-4">
          <div className="bella-card p-3 p-md-4">
            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
              <h2 className="h6 fw-bold mb-0">
                {editId ? 'Editar Producto' : 'Agregar Producto'}
              </h2>
              {!isSupabaseConfigured && (
                <button
                  type="button"
                  className="btn btn-sm btn-link text-cocoa p-0"
                  onClick={() => {
                    void resetDemo.mutateAsync();
                    resetForm();
                    showToast('Inventario restaurado al catálogo base.');
                  }}
                >
                  Restaurar base
                </button>
              )}
            </div>

            <form onSubmit={(e) => void handleSubmit(e)}>
              <div className="mb-2">
                <label className="form-label small fw-semibold mb-1">Nombre del producto *</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Ej. Crema Facial Nocturna"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold mb-1">Categoría *</label>
                  <select
                    className="form-select form-select-sm"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  >
                    <option value="estrella">2 en 1 Estrella</option>
                    <option value="recargas">Recargas</option>
                    <option value="complementos">Complementos</option>
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold mb-1">Etiqueta *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Ej. Nuevo"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold mb-1">Precio (Bs) *</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    className="form-control form-control-sm"
                    placeholder="24.00"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold mb-1">Stock (unidades) *</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className="form-control form-control-sm"
                    placeholder="20"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="mb-2">
                <label className="form-label small fw-semibold mb-1">
                  Ingredientes / Tags (coma)
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Aceite de Jojoba, Aceite de Coco, Manteca de Karité, Vitamina E"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                />
              </div>
              <div className="mb-2">
                <label className="form-label small fw-semibold mb-1">Imagen de estudio</label>
                <select
                  className="form-select form-select-sm"
                  value={studioImg}
                  onChange={(e) => setStudioImg(e.target.value)}
                >
                  {STUDIO_IMAGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mb-2">
                <label className="form-label small fw-semibold mb-1">
                  Subir foto propia {isSupabaseConfigured ? '(Supabase Storage)' : '(Local)'}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  className="form-control form-control-sm"
                  disabled={uploadImage.isPending}
                  onChange={(e) => void handleFileUpload(e)}
                />
              </div>
              <div className="mb-2">
                <label className="form-label small fw-semibold mb-1">
                  O URL personalizada (opcional)
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="https://... o /assets/images/..."
                  value={customImg}
                  onChange={(e) => setCustomImg(e.target.value)}
                />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-semibold mb-1">Descripción *</label>
                <textarea
                  rows={2}
                  className="form-control form-control-sm"
                  placeholder="Describe la fórmula y beneficios..."
                  value={shortDesc}
                  onChange={(e) => setShortDesc(e.target.value)}
                  required
                />
              </div>
              <div className="d-flex gap-2">
                <button
                  type="submit"
                  disabled={upsertProduct.isPending}
                  className="btn btn-terracotta btn-sm flex-grow-1"
                >
                  <i className={`bi ${editId ? 'bi-check2-circle' : 'bi-plus-circle'} me-1`} />
                  {editId ? 'Actualizar producto' : 'Guardar en inventario'}
                </button>
                {editId && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                    onClick={resetForm}
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="d-flex flex-column gap-2">
            {products.map((p) => {
              const pillClass =
                p.stock <= 0
                  ? 'stock-pill--out'
                  : p.stock <= 5
                    ? 'stock-pill--low'
                    : 'stock-pill--ok';
              const pillText =
                p.stock <= 0 ? 'Agotado (0)' : p.stock <= 5 ? `Bajo (${p.stock})` : `Stock: ${p.stock}`;

              return (
                <div key={p.id} className="admin-row-card d-flex align-items-center gap-3">
                  <img src={p.image_url} alt={p.name} className="admin-inv-thumb" />
                  <div className="flex-grow-1 min-w-0">
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                      <div className="fw-bold small text-truncate">{p.name}</div>
                      <span className="fw-bold text-terracotta">{formatMoney(p.price)}</span>
                    </div>
                    <div className="d-flex flex-wrap align-items-center gap-2 mt-1 mb-2">
                      <span className="badge rounded-pill text-bg-light border text-dark">
                        {p.category}
                      </span>
                      <span className={`stock-pill ${pillClass}`}>{pillText}</span>
                    </div>
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                      <div className="btn-group btn-group-sm" role="group" aria-label="Ajustar stock">
                        {[-1, 1, 10].map((delta) => (
                          <button
                            key={delta}
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() =>
                              void adjustStock.mutateAsync({
                                id: p.id,
                                currentStock: p.stock,
                                delta,
                              })
                            }
                          >
                            {delta > 0 ? `+${delta}` : delta}
                          </button>
                        ))}
                      </div>
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-terracotta py-0 px-2"
                          onClick={() => handleEdit(p)}
                        >
                          <i className="bi bi-pencil-square" /> Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger rounded-pill py-0 px-2"
                          onClick={() => void handleDelete(p)}
                          aria-label={`Eliminar ${p.name}`}
                        >
                          <i className="bi bi-trash3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
