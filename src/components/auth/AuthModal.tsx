import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '@/components/common/Modal';
import { BOLIVIA_DEPARTMENTS } from '@/lib/config';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuthStore } from '@/stores/useAuthStore';
import { useToastStore } from '@/stores/useToastStore';

export function AuthModal() {
  const {
    authModalOpen,
    authModalForCheckout,
    loading,
    closeAuthModal,
    signIn,
    signUp,
    demoLogin,
  } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);
  const navigate = useNavigate();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDept, setRegDept] = useState<string>('Santa Cruz');
  const [regPassword, setRegPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!loginEmail.trim() || loginPassword.length < 6) {
      setErrorMsg('Ingresa tu correo y una contraseña de al menos 6 caracteres.');
      return;
    }
    const res = await signIn(loginEmail, loginPassword);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'No se pudo iniciar sesión.');
      return;
    }
    showToast(`¡Bienvenido/a, ${res.profile?.full_name ?? 'Cliente'}!`);
    setLoginEmail('');
    setLoginPassword('');
    if (res.profile?.role === 'admin' && !authModalForCheckout) {
      navigate('/admin');
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!regName.trim() || !regEmail.trim() || regPassword.length < 6) {
      setErrorMsg('Completa tu nombre, correo y una contraseña de al menos 6 caracteres.');
      return;
    }
    const res = await signUp({
      fullName: regName,
      email: regEmail,
      department: regDept,
      password: regPassword,
    });
    if (!res.ok) {
      setErrorMsg(res.error ?? 'No se pudo crear la cuenta.');
      return;
    }
    if (res.needsEmailConfirmation) {
      showToast('Cuenta creada. Revisa tu correo para confirmar tu cuenta e iniciar sesión.');
    } else {
      showToast(`¡Cuenta creada! Bienvenido/a, ${regName.trim()}.`);
    }
    setRegName('');
    setRegEmail('');
    setRegPassword('');
  };

  const handleDemo = (role: 'cliente' | 'admin') => {
    demoLogin(role);
    showToast(role === 'admin' ? 'Sesión Admin (Preview local).' : 'Sesión Cliente Demo iniciada.');
    if (role === 'admin' && !authModalForCheckout) {
      navigate('/admin');
    }
  };

  return (
    <Modal open={authModalOpen} onClose={closeAuthModal} size="md" ariaLabel="Cuenta BellaSkin">
      <div className="d-flex justify-content-between align-items-center px-4 py-3 border-bottom bg-cream-soft">
        <div className="d-flex align-items-center gap-2">
          <img src="/favicon.svg" alt="BellaSkin" width={30} height={30} />
          <div>
            <span className="small text-terracotta fw-bold text-uppercase d-block lh-1">
              Cuenta BellaSkin
            </span>
            <h3 className="h5 fw-bold mb-0">Inicia sesión o regístrate</h3>
          </div>
        </div>
        <button type="button" className="btn-close" onClick={closeAuthModal} aria-label="Cerrar" />
      </div>

      <div className="p-4 bella-modal-body-scroll">
        {authModalForCheckout && (
          <div className="alert alert-warning small py-2 px-3 mb-3" role="alert">
            <i className="bi bi-shield-lock-fill me-1" />
            Para finalizar tu compra y emitir tu factura, primero inicia sesión o crea tu cuenta.
          </div>
        )}

        {errorMsg && (
          <div className="alert alert-danger small py-2 px-3 mb-3" role="alert">
            <i className="bi bi-exclamation-triangle-fill me-1" />
            {errorMsg}
          </div>
        )}

        <ul className="nav nav-pills nav-fill gap-2 mb-3 auth-tabs-pills" role="tablist">
          <li className="nav-item" role="presentation">
            <button
              type="button"
              className={`nav-link rounded-pill fw-semibold small ${tab === 'login' ? 'active' : ''}`}
              onClick={() => {
                setTab('login');
                setErrorMsg(null);
              }}
            >
              Iniciar Sesión
            </button>
          </li>
          <li className="nav-item" role="presentation">
            <button
              type="button"
              className={`nav-link rounded-pill fw-semibold small ${tab === 'register' ? 'active' : ''}`}
              onClick={() => {
                setTab('register');
                setErrorMsg(null);
              }}
            >
              Crear Cuenta
            </button>
          </li>
        </ul>

        {tab === 'login' ? (
          <div>
            <form onSubmit={(e) => void handleLogin(e)}>
              <div className="mb-3">
                <label htmlFor="loginEmail" className="form-label small fw-semibold">
                  Correo electrónico *
                </label>
                <input
                  id="loginEmail"
                  type="email"
                  className="form-control"
                  placeholder="tu@correo.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                />
              </div>
              <div className="mb-3">
                <label htmlFor="loginPassword" className="form-label small fw-semibold">
                  Contraseña *
                </label>
                <input
                  id="loginPassword"
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  minLength={6}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </div>
              <button type="submit" disabled={loading} className="btn btn-terracotta w-100 mb-2">
                <i className="bi bi-box-arrow-in-right me-2" />
                {loading ? 'Ingresando...' : 'Entrar a mi cuenta'}
              </button>
            </form>

            {!isSupabaseConfigured && (
              <div className="mt-3 pt-3 border-top">
                <div className="small text-cocoa text-center mb-2">
                  Accesos rápidos (Modo Preview Local sin .env)
                </div>
                <button
                  type="button"
                  onClick={() => handleDemo('cliente')}
                  className="btn btn-outline-terracotta w-100 btn-sm mb-2"
                >
                  <i className="bi bi-lightning-charge me-1" />
                  Acceso rápido cliente demo
                </button>
                <button
                  type="button"
                  onClick={() => handleDemo('admin')}
                  className="btn btn-dark rounded-pill w-100 btn-sm"
                >
                  <i className="bi bi-shield-lock-fill me-1" />
                  Entrar como Administrador (Demo)
                </button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={(e) => void handleRegister(e)}>
            <div className="mb-3">
              <label htmlFor="regName" className="form-label small fw-semibold">
                Nombre completo *
              </label>
              <input
                id="regName"
                type="text"
                className="form-control"
                placeholder="Ej. Marco Justiniano"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                required
              />
            </div>
            <div className="mb-3">
              <label htmlFor="regEmail" className="form-label small fw-semibold">
                Correo electrónico *
              </label>
              <input
                id="regEmail"
                type="email"
                className="form-control"
                placeholder="marco@ejemplo.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
              />
            </div>
            <div className="mb-3">
              <label htmlFor="regDepartment" className="form-label small fw-semibold">
                Departamento *
              </label>
              <select
                id="regDepartment"
                className="form-select"
                value={regDept}
                onChange={(e) => setRegDept(e.target.value)}
                required
              >
                {BOLIVIA_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
            <div className="mb-3">
              <label htmlFor="regPassword" className="form-label small fw-semibold">
                Contraseña *
              </label>
              <input
                id="regPassword"
                type="password"
                className="form-control"
                placeholder="Mínimo 6 caracteres"
                minLength={6}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" disabled={loading} className="btn btn-terracotta w-100">
              <i className="bi bi-person-plus-fill me-2" />
              {loading ? 'Creando cuenta...' : 'Crear cuenta y continuar'}
            </button>
          </form>
        )}
      </div>
    </Modal>
  );
}
