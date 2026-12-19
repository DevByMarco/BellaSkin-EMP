import { useState, type FormEvent } from 'react';
import { useDeleteStaff, useToggleStaffStatus, useUpsertStaff } from '@/hooks/useStaff';
import { BOLIVIA_DEPARTMENTS, STAFF_ROLES } from '@/lib/config';
import { getInitials } from '@/lib/formatters';
import { useToastStore } from '@/stores/useToastStore';
import type { StaffMember, StaffStatus } from '@/types/database';

interface AdminStaffSectionProps {
  staff: StaffMember[];
  defaultRole?: string;
}

export function AdminStaffSection({ staff, defaultRole }: AdminStaffSectionProps) {
  const upsertStaff = useUpsertStaff();
  const toggleStatus = useToggleStaffStatus();
  const deleteStaff = useDeleteStaff();
  const showToast = useToastStore((s) => s.showToast);

  const [editId, setEditId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<string>(defaultRole || STAFF_ROLES[0]);
  const [department, setDepartment] = useState<string>('Santa Cruz');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<StaffStatus>('activo');
  const [email, setEmail] = useState('');

  const resetForm = () => {
    setEditId(null);
    setFullName('');
    setRole(STAFF_ROLES[0]);
    setDepartment('Santa Cruz');
    setPhone('');
    setStatus('activo');
    setEmail('');
  };

  const handleEdit = (m: StaffMember) => {
    setEditId(m.id);
    setFullName(m.full_name);
    setRole(m.role);
    setDepartment(m.department);
    setPhone(m.phone);
    setStatus(m.status);
    setEmail(m.email);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !email.trim()) {
      showToast('Completa los datos del miembro de personal.');
      return;
    }
    try {
      await upsertStaff.mutateAsync({
        id: editId ?? undefined,
        full_name: fullName,
        role,
        department,
        phone,
        email,
        status,
      });
      showToast(editId ? `Datos de ${fullName} actualizados.` : `${fullName} agregado al personal.`);
      resetForm();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al guardar personal.');
    }
  };

  return (
    <section>
      <div className="row g-4 align-items-start">
        <div className="col-lg-4">
          <div className="bella-card p-3 p-md-4">
            <h2 className="h6 fw-bold mb-3 pb-2 border-bottom">
              {editId ? 'Editar Personal' : 'Registrar Personal'}
            </h2>
            <form onSubmit={(e) => void handleSubmit(e)}>
              <div className="mb-2">
                <label className="form-label small fw-semibold mb-1">Nombre completo *</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Ej. Valeria Méndez"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold mb-1">Cargo *</label>
                  <select
                    className="form-select form-select-sm"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    {STAFF_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold mb-1">Sede / Dpto *</label>
                  <select
                    className="form-select form-select-sm"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                  >
                    {BOLIVIA_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold mb-1">Teléfono *</label>
                  <input
                    type="tel"
                    className="form-control form-control-sm"
                    placeholder="+591 710 00000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold mb-1">Estado *</label>
                  <select
                    className="form-select form-select-sm"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StaffStatus)}
                  >
                    <option value="activo">Activo</option>
                    <option value="inactivo">Inactivo</option>
                  </select>
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label small fw-semibold mb-1">Correo laboral *</label>
                <input
                  type="email"
                  className="form-control form-control-sm"
                  placeholder="valeria@bellaskin.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="d-flex gap-2">
                <button
                  type="submit"
                  disabled={upsertStaff.isPending}
                  className="btn btn-terracotta btn-sm flex-grow-1"
                >
                  <i className={`bi ${editId ? 'bi-check2-circle' : 'bi-person-plus'} me-1`} />
                  {editId ? 'Actualizar personal' : 'Guardar personal'}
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
            {staff.length === 0 ? (
              <div className="bella-card p-4 text-center small text-cocoa">
                No hay personal registrado todavía. Usa el formulario para agregar a tu equipo.
              </div>
            ) : (
              staff.map((member) => {
                const isActive = member.status === 'activo';
                return (
                  <div key={member.id} className="admin-row-card d-flex align-items-center gap-3">
                    <div className="staff-avatar">{getInitials(member.full_name)}</div>
                    <div className="flex-grow-1 min-w-0">
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div className="fw-bold small text-truncate">{member.full_name}</div>
                        <span
                          className={`badge rounded-pill ${
                            isActive ? 'text-bg-success' : 'text-bg-secondary'
                          }`}
                        >
                          {isActive ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>
                      <div className="small text-terracotta fw-semibold">
                        {member.role} · {member.department}
                      </div>
                      <div className="small text-cocoa text-truncate">
                        {member.phone} · {member.email}
                      </div>
                      <div className="d-flex flex-wrap gap-2 mt-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary rounded-pill py-0 px-2"
                          onClick={() =>
                            void toggleStatus.mutateAsync({
                              id: member.id,
                              currentStatus: member.status,
                            })
                          }
                        >
                          {isActive ? 'Desactivar' : 'Activar'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-terracotta py-0 px-2"
                          onClick={() => handleEdit(member)}
                        >
                          <i className="bi bi-pencil-square" /> Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger rounded-pill py-0 px-2"
                          onClick={async () => {
                            if (!window.confirm(`¿Eliminar a ${member.full_name}?`)) return;
                            await deleteStaff.mutateAsync(member.id);
                            showToast(`${member.full_name} eliminado del personal.`);
                          }}
                        >
                          <i className="bi bi-trash3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
