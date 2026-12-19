import { useState, type CSSProperties } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getInitials } from '@/lib/formatters';
import { useAuthStore } from '@/stores/useAuthStore';
import { useCartStore } from '@/stores/useCartStore';
import { useThemeStore } from '@/stores/useThemeStore';
import { useToastStore } from '@/stores/useToastStore';
import type { ThemeMode } from '@/types/database';

interface MobileBottomNavProps {
  onOpenEditProfile: () => void;
}

const NAV_TABS = [
  { id: 'inicio', label: 'Inicio', to: '/', icon: 'bi-house-door', activeIcon: 'bi-house-door-fill' },
  { id: 'productos', label: 'Productos', to: '/productos', icon: 'bi-grid', activeIcon: 'bi-grid-fill' },
  { id: 'carrito', label: 'Carrito', to: '/carrito', icon: 'bi-bag-heart', activeIcon: 'bi-bag-heart-fill' },
  { id: 'pedidos', label: 'Pedidos', to: '/mis-pedidos', icon: 'bi-box-seam', activeIcon: 'bi-box-seam-fill' },
  { id: 'cuenta', label: 'Más', to: null, icon: 'bi-person', activeIcon: 'bi-person-fill' },
] as const;

export function MobileBottomNav({ onOpenEditProfile }: MobileBottomNavProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, openAuthModal, signOut } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const items = useCartStore((s) => s.items);
  const showToast = useToastStore((s) => s.showToast);

  const [sheetOpen, setSheetOpen] = useState(false);

  const cartUnits = items.reduce((sum, i) => sum + i.qty, 0);

  const activeIdx = sheetOpen
    ? 4
    : pathname === '/'
      ? 0
      : pathname.startsWith('/productos')
        ? 1
        : pathname.startsWith('/carrito')
          ? 2
          : pathname.startsWith('/mis-pedidos')
            ? 3
            : 4; // /nosotros, /contacto u otros

  const handleTabClick = (tab: (typeof NAV_TABS)[number]) => {
    if (tab.to === null) {
      setSheetOpen((prev) => !prev);
      return;
    }
    setSheetOpen(false);
    navigate(tab.to);
  };

  const handleTheme = (next: ThemeMode) => {
    setTheme(next);
    showToast(next === 'christmas' ? 'Tema Navidad activado.' : 'Tema Claro original activado.');
  };

  const handleLogout = async () => {
    setSheetOpen(false);
    await signOut();
    showToast('Sesión cerrada.');
  };

  const isAdmin = user?.role === 'admin';

  return (
    <>
      {/* Hoja inferior "Más / Cuenta" (Nosotros, Contacto, Perfil, Tema, Admin) */}
      {sheetOpen && (
        <div
          className="mobile-sheet-backdrop d-lg-none"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSheetOpen(false);
          }}
        >
          <div className="mobile-sheet-panel" role="dialog" aria-label="Menú y cuenta BellaSkin">
            <div className="mobile-sheet-handle" />

            {user ? (
              <div className="d-flex align-items-center gap-3 p-3 rounded-4 bg-cream-soft border mb-3">
                <div className="profile-avatar-lg">{getInitials(user.full_name)}</div>
                <div className="min-w-0 flex-grow-1">
                  <div className="d-flex align-items-center gap-1">
                    <span className="fw-bold text-dark text-truncate">{user.full_name}</span>
                    {isAdmin && (
                      <span className="badge rounded-pill text-bg-danger" style={{ fontSize: '0.65rem' }}>
                        Admin
                      </span>
                    )}
                  </div>
                  <div className="small text-cocoa text-truncate">{user.email}</div>
                  <span className="profile-dept-badge mt-1">
                    <i className="bi bi-geo-alt-fill" />
                    <span>{user.department || 'Santa Cruz'}</span>
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-4 bg-cream-soft border mb-3 d-flex align-items-center justify-content-between gap-2">
                <div>
                  <div className="fw-bold small">Cuenta BellaSkin</div>
                  <div className="text-cocoa" style={{ fontSize: '0.76rem' }}>
                    Inicia sesión para seguir tus pedidos
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-terracotta px-3"
                  onClick={() => {
                    setSheetOpen(false);
                    openAuthModal({ forCheckout: false });
                  }}
                >
                  Entrar
                </button>
              </div>
            )}

            <div className="d-flex flex-column gap-1 mb-3">
              {user && (
                <button
                  type="button"
                  className="profile-menu-item"
                  onClick={() => {
                    setSheetOpen(false);
                    onOpenEditProfile();
                  }}
                >
                  <i className="bi bi-person text-terracotta" />
                  <span>Mi Perfil</span>
                </button>
              )}
              {isAdmin && (
                <Link
                  to="/admin"
                  className="profile-menu-item text-decoration-none"
                  onClick={() => setSheetOpen(false)}
                >
                  <i className="bi bi-speedometer2 text-terracotta" />
                  <span>Panel Administrador</span>
                </Link>
              )}
              <Link
                to="/nosotros"
                className="profile-menu-item text-decoration-none"
                onClick={() => setSheetOpen(false)}
              >
                <i className="bi bi-heart text-terracotta" />
                <span>Sobre Nosotros</span>
              </Link>
              <Link
                to="/contacto"
                className="profile-menu-item text-decoration-none"
                onClick={() => setSheetOpen(false)}
              >
                <i className="bi bi-geo-alt text-terracotta" />
                <span>Contacto y Ubicación</span>
              </Link>
            </div>

            <div className="pt-2 border-top mb-2">
              <div className="small fw-semibold text-cocoa mb-2">Tema visual</div>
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

            {user && (
              <div className="pt-2 border-top">
                <button
                  type="button"
                  className="profile-logout-btn"
                  onClick={() => void handleLogout()}
                >
                  <i className="bi bi-box-arrow-right" />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Barra de navegación inferior curva (solo móvil < lg) */}
      <nav
        className="mobile-curved-nav d-lg-none"
        aria-label="Navegación móvil"
        style={{ '--active-idx': activeIdx } as CSSProperties}
      >
        <div className="mobile-curved-nav__shell">
          {/* Fondo blanco con muesca curva SVG animada por GPU */}
          <div className="mobile-curved-nav__bg" aria-hidden="true">
            <div className="mobile-curved-nav__notch-track">
              <div className="mobile-curved-nav__wing" />
              <svg
                className="mobile-curved-nav__notch-svg"
                width="96"
                height="66"
                viewBox="0 0 96 66"
                preserveAspectRatio="none"
              >
                <path
                  d="M0,0 C18,0 16,34 48,34 C80,34 78,0 96,0 L96,66 L0,66 Z"
                  fill="currentColor"
                />
              </svg>
              <div className="mobile-curved-nav__wing" />
            </div>
          </div>

          {/* Burbuja circular elevada del ítem activo */}
          <div className="mobile-curved-nav__bubble" aria-hidden="true" />

          {/* 5 botones táctiles */}
          <div className="mobile-curved-nav__items">
            {NAV_TABS.map((tab, idx) => {
              const isActive = idx === activeIdx;
              const isCart = tab.id === 'carrito';
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`mobile-curved-nav__item ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleTabClick(tab)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className="mobile-curved-nav__icon-wrap">
                    <i className={`bi ${isActive ? tab.activeIcon : tab.icon}`} />
                    {isCart && cartUnits > 0 && (
                      <span className="mobile-curved-nav__cart-badge">
                        {cartUnits > 9 ? '9+' : cartUnits}
                      </span>
                    )}
                  </span>
                  <span className="mobile-curved-nav__label">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}
