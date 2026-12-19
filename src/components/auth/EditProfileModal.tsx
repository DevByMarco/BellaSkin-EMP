import { useState, type FormEvent } from 'react';
import { Modal } from '@/components/common/Modal';
import { BOLIVIA_DEPARTMENTS } from '@/lib/config';
import { useAuthStore } from '@/stores/useAuthStore';
import { useToastStore } from '@/stores/useToastStore';
import type { Profile } from '@/types/database';

interface EditProfileModalProps {
  open: boolean;
  onClose: () => void;
}

function EditProfileForm({ user, onClose }: { user: Profile; onClose: () => void }) {
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const showToast = useToastStore((s) => s.showToast);

  const [fullName, setFullName] = useState(user.full_name);
  const [department, setDepartment] = useState(user.department || 'Santa Cruz');
  const [phone, setPhone] = useState(user.phone || '');
  const [taxId, setTaxId] = useState(user.tax_id || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setSaving(true);
    const res = await updateProfile({ fullName, department, phone, taxId });
    setSaving(false);
    if (!res.ok) {
      showToast(res.error ?? 'No se pudo actualizar tu perfil.');
      return;
    }
    showToast('Perfil actualizado.');
    onClose();
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="p-4">
      <div className="mb-3">
        <label htmlFor="editProfName" className="form-label small fw-semibold">
          Nombre completo *
        </label>
        <input
          id="editProfName"
          type="text"
          className="form-control"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />
      </div>
      <div className="mb-3">
        <label className="form-label small fw-semibold">Correo electrónico</label>
        <input type="email" className="form-control" value={user.email} disabled />
      </div>
      <div className="mb-3">
        <label htmlFor="editProfDept" className="form-label small fw-semibold">
          Departamento *
        </label>
        <select
          id="editProfDept"
          className="form-select"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          required
        >
          {BOLIVIA_DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>
      <div className="row g-2 mb-3">
        <div className="col-6">
          <label htmlFor="editProfPhone" className="form-label small fw-semibold">
            WhatsApp / Tel.
          </label>
          <input
            id="editProfPhone"
            type="tel"
            className="form-control"
            placeholder="+591 700..."
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div className="col-6">
          <label htmlFor="editProfTaxId" className="form-label small fw-semibold">
            NIT / CI
          </label>
          <input
            id="editProfTaxId"
            type="text"
            className="form-control"
            placeholder="Ej. 7845123"
            value={taxId}
            onChange={(e) => setTaxId(e.target.value)}
          />
        </div>
      </div>
      <button type="submit" disabled={saving} className="btn btn-terracotta w-100">
        {saving ? 'Guardando...' : 'Guardar cambios'}
      </button>
    </form>
  );
}

export function EditProfileModal({ open, onClose }: EditProfileModalProps) {
  const user = useAuthStore((s) => s.user);

  return (
    <Modal open={open && Boolean(user)} onClose={onClose} size="sm" ariaLabel="Editar Mi Perfil">
      <div className="d-flex justify-content-between align-items-center px-4 py-3 border-bottom bg-cream-soft">
        <h3 className="h5 fw-bold mb-0">Mi Perfil</h3>
        <button type="button" className="btn-close" onClick={onClose} aria-label="Cerrar" />
      </div>
      {user && <EditProfileForm key={`${user.id}-${open ? 'open' : 'closed'}`} user={user} onClose={onClose} />}
    </Modal>
  );
}
