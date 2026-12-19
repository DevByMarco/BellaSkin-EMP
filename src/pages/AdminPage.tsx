import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { NotificationBell } from '@/components/common/NotificationBell';
import { Snowfall } from '@/components/common/Snowfall';
import { AdminInventorySection } from '@/features/admin/AdminInventorySection';
import { AdminMarketingSection } from '@/features/admin/AdminMarketingSection';
import { AdminOrdersSection } from '@/features/admin/AdminOrdersSection';
import { AdminStaffSection } from '@/features/admin/AdminStaffSection';
import { useContactMessages } from '@/hooks/useContactMessages';
import { useCoupons } from '@/hooks/useCoupons';
import { useAllOrders } from '@/hooks/useOrders';
import { useProducts } from '@/hooks/useProducts';
import { useStaff } from '@/hooks/useStaff';
import { formatMoney, getInitials } from '@/lib/formatters';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuthStore } from '@/stores/useAuthStore';
import { useThemeStore } from '@/stores/useThemeStore';
import { useToastStore } from '@/stores/useToastStore';
import type { ThemeMode } from '@/types/database';

type AdminSection = 'orders' | 'inventory' | 'staff' | 'marketing';

const SECTION_TITLES: Record<AdminSection, string> = {
  orders: 'Gestión de Pedidos',
  inventory: 'Inventario y Productos',
  staff: 'Gestión de Personal',
  marketing: 'Mensajes y Cupones',
};

export function AdminPage() {
  const { user, loading, signIn, signOut, demoLogin } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const showToast = useToastStore((s) => s.showToast);
  const navigate = useNavigate();

  const isAdmin = user?.role === 'admin';

  const { data: orders = [] } = useAllOrders(isAdmin);
  const { data: products = [] } = useProducts(true);
  const { data: staff = [] } = useStaff(isAdmin);
  const { data: coupons = [] } = useCoupons(true);
  const { data: messages = [] } = useContactMessages(isAdmin);

  const [section, setSection] = useState<AdminSection>('orders');
  const [defaultStaffRole, setDefaultStaffRole] = useState<string | undefined>(undefined);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dropdownOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [dropdownOpen]);

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const res = await signIn(email, password);
    if (!res.ok) {
      setLoginError(res.error ?? 'Credenciales incorrectas.');
      return;
    }
    if (res.profile?.role !== 'admin') {
      setLoginError(
        'Esta cuenta no tiene rol de Administrador. Promuévela desde Supabase SQL Editor (ver supabase/README.md).'
      );
      return;
    }
    showToast('Bienvenido al Centro de Control BellaSkin.');
  };

  const handleLogout = async () => {
    await signOut();
    showToast('Sesión de administrador cerrada.');
    navigate('/');
  };

  const handleTheme = (next: ThemeMode) => {
    setTheme(next);
    showToast(next === 'christmas' ? 'Tema Navidad activado.' : 'Tema Claro original activado.');
  };

  // PANTALLA 1: LOGIN EXCLUSIVO DE ADMINISTRADOR
  if (!isAdmin) {
    return (
      <>
        <Snowfall />
        <div className="admin-gate-wrapper">
          <div className="bella-card p-4 p-md-5 w-100" style={{ maxWidth: 440 }}>
            <div className="text-center mb-4">
              <div className="d-inline-flex align-items-center gap-2 mb-2">
                <img src="/favicon.svg" alt="BellaSkin" width={42} height={42} />
                <span className="brand-wordmark fs-3">
                  <span className="bella">Bella</span>
                  <span className="skin">Skin</span>
                </span>
              </div>
              <span className="bella-eyebrow d-inline-block mb-2">Acceso Restringido</span>
              <h1 className="h3 fw-bold mb-1">Portal de Administrador</h1>
              <p className="small text-cocoa mb-0">
                Inicia sesión con cuenta de administrador para gestionar inventario, personal y
                pedidos.
              </p>
            </div>

            {loginError && (
              <div className="alert alert-danger small py-2 px-3 mb-3">{loginError}</div>
            )}

            <form onSubmit={(e) => void handleAdminLogin(e)}>
              <div className="mb-3">
                <label htmlFor="adminLoginEmail" className="form-label small fw-semibold">
                  Correo de administrador *
                </label>
                <input
                  id="adminLoginEmail"
                  type="email"
                  className="form-control"
                  placeholder="admin@bellaskin.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="mb-3">
                <label htmlFor="adminLoginPassword" className="form-label small fw-semibold">
                  Contraseña *
                </label>
                <input
                  id="adminLoginPassword"
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <button type="submit" disabled={loading} className="btn btn-terracotta w-100 mb-2">
                <i className="bi bi-shield-lock-fill me-2" />
                {loading ? 'Verificando...' : 'Entrar al Panel Admin'}
              </button>
            </form>

            {!isSupabaseConfigured && (
              <button
                type="button"
                className="btn btn-dark rounded-pill w-100 btn-sm mb-3"
                onClick={() => {
                  demoLogin('admin');
                  showToast('Sesión de Administrador (Preview) iniciada.');
                }}
              >
                <i className="bi bi-lightning-charge me-1" />
                Entrar como Administrador (Demo Local)
              </button>
            )}

            <div className="text-center pt-2 border-top">
              <Link to="/" className="small text-terracotta fw-semibold text-decoration-none">
                <i className="bi bi-arrow-left me-1" />
                Volver a la tienda BellaSkin
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  // KPIs en vivo
  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelado')
    .reduce((acc, o) => acc + o.total, 0);
  const activeOrders = orders.filter(
    (o) => o.status !== 'entregado' && o.status !== 'cancelado'
  ).length;
  const totalStock = products.reduce((acc, p) => acc + Math.max(0, p.stock), 0);
  const lowStockCount = products.filter((p) => p.stock <= 5).length;
  const activeStaffCount = staff.filter((s) => s.status === 'activo').length;
  const unreadMessages = messages.filter((m) => !m.is_read).length;
  const initials = getInitials(user.full_name);

  return (
    <>
      <Snowfall />
      <div className="admin-shell">
        <aside className="admin-sidebar d-none d-lg-flex flex-column justify-content-between p-3">
          <div>
            <Link
              to="/"
              className="d-flex align-items-center gap-2 text-decoration-none px-2 py-2 mb-4"
            >
              <img src="/favicon.svg" alt="BellaSkin" width={36} height={36} />
              <div>
                <div className="brand-wordmark fs-5 lh-1">
                  <span className="bella">Bella</span>
                  <span className="skin">Skin</span>
                </div>
                <div className="text-cocoa" style={{ fontSize: '0.72rem' }}>
                  Centro de Control
                </div>
              </div>
            </Link>

            <div
              className="small text-uppercase fw-bold text-cocoa px-2 mb-2"
              style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}
            >
              Administración
            </div>

            <nav className="d-flex flex-column gap-1" aria-label="Navegación de administrador">
              <button
                type="button"
                className={`admin-sidebar-btn ${section === 'orders' ? 'is-active' : ''}`}
                onClick={() => setSection('orders')}
              >
                <i className="bi bi-truck" />
                <span>Gestión de Pedidos</span>
                <span className="badge rounded-pill text-bg-warning text-dark ms-auto">
                  {activeOrders}
                </span>
              </button>
              <button
                type="button"
                className={`admin-sidebar-btn ${section === 'inventory' ? 'is-active' : ''}`}
                onClick={() => setSection('inventory')}
              >
                <i className="bi bi-box-seam" />
                <span>Inventario</span>
                <span className="badge rounded-pill text-bg-light border text-dark ms-auto">
                  {products.length}
                </span>
              </button>
              <button
                type="button"
                className={`admin-sidebar-btn ${section === 'staff' ? 'is-active' : ''}`}
                onClick={() => setSection('staff')}
              >
                <i className="bi bi-people-fill" />
                <span>Personal</span>
                <span className="badge rounded-pill text-bg-light border text-dark ms-auto">
                  {activeStaffCount}
                </span>
              </button>
              <button
                type="button"
                className={`admin-sidebar-btn ${section === 'marketing' ? 'is-active' : ''}`}
                onClick={() => setSection('marketing')}
              >
                <i className="bi bi-envelope-paper" />
                <span>Mensajes &amp; Cupones</span>
                {unreadMessages > 0 && (
                  <span className="badge rounded-pill text-bg-danger ms-auto">
                    {unreadMessages}
                  </span>
                )}
              </button>
            </nav>
          </div>

          <div className="pt-3 border-top d-flex flex-column gap-2">
            <Link to="/" className="btn btn-sm btn-outline-terracotta w-100">
              <i className="bi bi-shop me-1" />
              Ver Tienda
            </Link>
            <button
              type="button"
              className="btn btn-sm btn-outline-danger rounded-pill w-100"
              onClick={() => void handleLogout()}
            >
              <i className="bi bi-box-arrow-right me-1" />
              Cerrar Sesión
            </button>
          </div>
        </aside>

        <div className="admin-main d-flex flex-column">
          <header className="admin-topbar">
            <div className="container-fluid px-3 px-lg-4 py-2 d-flex align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2 min-w-0">
                <img src="/favicon.svg" alt="BellaSkin" width={30} height={30} className="d-lg-none" />
                <div>
                  <span
                    className="small text-terracotta fw-bold text-uppercase d-none d-sm-block lh-1"
                    style={{ fontSize: '0.7rem' }}
                  >
                    Panel de Control Exclusivo
                  </span>
                  <h1 className="h4 fw-bold mb-0 text-truncate">{SECTION_TITLES[section]}</h1>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2">
                <span className="nav-dept-pill d-none d-md-inline-flex">
                  <i className="bi bi-geo-alt-fill" />
                  <span>{user.department || 'Santa Cruz'}</span>
                </span>

                <NotificationBell
                  audience="admin"
                  onNavigateLink={(link) => {
                    if (
                      link === 'orders' ||
                      link === 'inventory' ||
                      link === 'staff' ||
                      link === 'marketing'
                    ) {
                      setSection(link);
                    }
                  }}
                />

                <div className="position-relative" ref={dropdownRef}>
                  <button
                    type="button"
                    className="profile-avatar-btn"
                    onClick={() => setDropdownOpen((o) => !o)}
                    aria-label="Perfil de administrador"
                  >
                    <span>{initials}</span>
                  </button>

                  {dropdownOpen && (
                    <div
                      className="profile-dropdown-card position-absolute end-0 mt-2"
                      style={{ zIndex: 1050 }}
                    >
                      <div className="profile-dropdown-header">
                        <div className="profile-avatar-lg">{initials}</div>
                        <div className="min-w-0">
                          <div className="d-flex align-items-center gap-1">
                            <div className="fw-bold text-dark text-truncate">{user.full_name}</div>
                            <span
                              className="badge rounded-pill text-bg-danger"
                              style={{ fontSize: '0.65rem' }}
                            >
                              Admin
                            </span>
                          </div>
                          <div className="small text-cocoa text-truncate mb-1">{user.email}</div>
                          <span className="profile-dept-badge">
                            <i className="bi bi-geo-alt-fill" />
                            <span>{user.department || 'Santa Cruz'}</span>
                          </span>
                        </div>
                      </div>

                      <div className="px-3 py-2 border-top">
                        <div className="small fw-semibold text-cocoa mb-2">Tema</div>
                        <div className="profile-theme-grid">
                          <button
                            type="button"
                            className={`profile-theme-box ${theme === 'original' ? 'is-active' : ''}`}
                            onClick={() => handleTheme('original')}
                          >
                            <i className="bi bi-sun-fill" />
                            <span>Claro</span>
                          </button>
                          <button
                            type="button"
                            className={`profile-theme-box ${theme === 'christmas' ? 'is-active' : ''}`}
                            onClick={() => handleTheme('christmas')}
                          >
                            <i className="bi bi-snow2" />
                            <span>Navidad</span>
                          </button>
                        </div>
                      </div>

                      <div className="p-2 border-top">
                        <Link to="/" className="profile-menu-item text-decoration-none">
                          <i className="bi bi-shop text-terracotta" />
                          <span>Ir a la tienda pública</span>
                        </Link>
                        <button
                          type="button"
                          className="profile-logout-btn"
                          onClick={() => void handleLogout()}
                        >
                          <i className="bi bi-box-arrow-right" />
                          <span>Cerrar Sesión</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="d-lg-none px-3 pb-2 d-flex flex-wrap gap-2 border-top pt-2">
              {(['orders', 'inventory', 'staff', 'marketing'] as AdminSection[]).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  className={`filter-pill py-1 px-3 small ${section === sec ? 'active' : ''}`}
                  onClick={() => setSection(sec)}
                >
                  {sec === 'orders'
                    ? 'Pedidos'
                    : sec === 'inventory'
                      ? 'Inventario'
                      : sec === 'staff'
                        ? 'Personal'
                        : 'Mensajes'}
                </button>
              ))}
              <Link to="/" className="btn btn-sm btn-outline-terracotta py-1 px-3 ms-auto">
                Tienda
              </Link>
            </div>
          </header>

          <main className="container-fluid px-3 px-lg-4 py-4 flex-grow-1">
            {/* 4 KPIs */}
            <div className="row g-3 mb-4">
              <div className="col-6 col-xl-3">
                <div className="admin-kpi-card">
                  <span className="admin-kpi-icon">
                    <i className="bi bi-cash-coin" />
                  </span>
                  <div>
                    <div className="small text-cocoa">Ventas Totales</div>
                    <div className="h5 fw-bold mb-0">{formatMoney(totalRevenue)}</div>
                  </div>
                </div>
              </div>
              <div className="col-6 col-xl-3">
                <div className="admin-kpi-card">
                  <span className="admin-kpi-icon">
                    <i className="bi bi-bag-check" />
                  </span>
                  <div>
                    <div className="small text-cocoa">Pedidos</div>
                    <div className="h5 fw-bold mb-0">
                      {orders.length} ({activeOrders} activos)
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-6 col-xl-3">
                <div className="admin-kpi-card">
                  <span className="admin-kpi-icon">
                    <i className="bi bi-boxes" />
                  </span>
                  <div>
                    <div className="small text-cocoa">Unidades en Stock</div>
                    <div className="h5 fw-bold mb-0">
                      {lowStockCount > 0 ? `${totalStock} (${lowStockCount} bajos)` : totalStock}
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-6 col-xl-3">
                <div className="admin-kpi-card">
                  <span className="admin-kpi-icon">
                    <i className="bi bi-people-fill" />
                  </span>
                  <div>
                    <div className="small text-cocoa">Personal Activo</div>
                    <div className="h5 fw-bold mb-0">
                      {activeStaffCount} / {staff.length}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {section === 'orders' && (
              <AdminOrdersSection
                orders={orders}
                staff={staff}
                onGoAddDelivery={() => {
                  setDefaultStaffRole('Delivery / Repartidor');
                  setSection('staff');
                }}
              />
            )}
            {section === 'inventory' && <AdminInventorySection products={products} />}
            {section === 'staff' && (
              <AdminStaffSection staff={staff} defaultRole={defaultStaffRole} />
            )}
            {section === 'marketing' && (
              <AdminMarketingSection coupons={coupons} messages={messages} />
            )}
          </main>
        </div>
      </div>
    </>
  );
}
