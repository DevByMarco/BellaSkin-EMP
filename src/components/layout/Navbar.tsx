import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { NotificationBell } from '@/components/common/NotificationBell';
import { useMyOrders } from '@/hooks/useOrders';
import { getInitials } from '@/lib/formatters';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuthStore } from '@/stores/useAuthStore';
import { useCartStore } from '@/stores/useCartStore';
import { useThemeStore } from '@/stores/useThemeStore';
import { useToastStore } from '@/stores/useToastStore';
import type { ThemeMode } from '@/types/database';

interface NavbarProps {
  onOpenEditProfile: () => void;
}

export function Navbar({ onOpenEditProfile }: NavbarProps) {
  const { user, openAuthModal, signOut } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const showToast = useToastStore((s) => s.showToast);
  const { items, lastAddedAt, setPendingCoupon } = useCartStore();
  const { data: myOrders = [] } = useMyOrders(user?.id);
  const navigate = useNavigate();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const totalUnits = items.reduce((sum, i) => sum + i.qty, 0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [dropdownOpen]);

  const handleThemeChange = (next: ThemeMode) => {
    setTheme(next);
    showToast(next === 'christmas' ? 'Tema Navidad activado.' : 'Tema Claro original activado.');
  };

  const handleApplyXmasCoupon = () => {
    setPendingCoupon('NAVIDAD15');
    navigate('/carrito');
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    await signOut();
    showToast('Sesión cerrada.');
  };

  const isAdmin = user?.role === 'admin';
  const initials = getInitials(user?.full_name ?? 'U');

  return (
    <header className="sticky-top">
      {!isSupabaseConfigured && (
        <div
          className="text-center py-1 px-2 small"
          style={{ background: '#2E221B', color: '#F7E8C3', fontSize: '0.78rem' }}
        >
          <i className="bi bi-database-gear me-1" />
          <strong>Modo Preview Local:</strong> configura <code>.env</code> con tu proyecto Supabase
          y ejecuta <code>supabase/schema_complete.sql</code> para activar la base de datos en vivo.
        </div>
      )}

      {theme === 'christmas' && (
        <div className="xmas-ribbon">
          <div className="container d-flex flex-wrap align-items-center justify-content-center gap-2 py-1 text-center small">
            <span>
              <i className="bi bi-stars text-warning me-1" />
              <strong>Edición Especial de Navidad BellaSkin:</strong> regala piel hidratada con el
              cupón <strong>NAVIDAD15</strong> (-15%)
            </span>
            <button
              type="button"
              onClick={handleApplyXmasCoupon}
              className="btn btn-xs btn-xmas-cta"
            >
              Aplicar NAVIDAD15
            </button>
          </div>
        </div>
      )}

      <nav
        className={`navbar navbar-expand-lg navbar-bellaskin py-2 ${scrolled ? 'scrolled' : ''}`}
        aria-label="Navegación principal"
      >
        <div className="container-fluid px-3 px-lg-4 px-xl-5">
          <Link
            className="navbar-brand d-flex align-items-center gap-2 text-decoration-none"
            to="/"
          >
            <img src="/favicon.svg" alt="BellaSkin Logo" width={40} height={40} />
            <span className="brand-wordmark">
              <span className="bella">Bella</span>
              <span className="skin">Skin</span>
            </span>
          </Link>

          {/* Acciones compactas en barra superior móvil (< lg): sin menú hamburguesa */}
          <div className="d-flex d-lg-none align-items-center gap-2 ms-auto">
            {user ? (
              <>
                <NotificationBell audience="cliente" />
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="btn btn-sm admin-nav-pill py-1 px-2"
                    style={{ fontSize: '0.74rem' }}
                  >
                    <i className="bi bi-speedometer2 me-1" />
                    Admin
                  </Link>
                )}
              </>
            ) : (
              <button
                type="button"
                className="btn btn-sm btn-outline-terracotta py-1 px-3"
                style={{ fontSize: '0.8rem' }}
                onClick={() => openAuthModal({ forCheckout: false })}
              >
                <i className="bi bi-person-circle me-1" />
                Entrar
              </button>
            )}
          </div>

          {/* Navegación completa de escritorio (>= lg): intacta */}
          <div className="d-none d-lg-flex align-items-center flex-grow-1">
            <ul className="navbar-nav mx-lg-auto align-items-lg-center gap-lg-1">
              <li className="nav-item">
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  Inicio
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink
                  to="/productos"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  Productos
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink
                  to="/nosotros"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  Sobre Nosotros
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink
                  to="/contacto"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  Contacto
                </NavLink>
              </li>
              {user && (
                <li className="nav-item">
                  <NavLink
                    to="/mis-pedidos"
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    Mis pedidos
                  </NavLink>
                </li>
              )}
              {isAdmin && (
                <li className="nav-item ms-lg-1">
                  <Link to="/admin" className="nav-link admin-nav-pill">
                    <i className="bi bi-speedometer2 me-1" />
                    Panel Admin
                  </Link>
                </li>
              )}
              <li className="nav-item ms-lg-2">
                <NavLink
                  to="/carrito"
                  className={({ isActive }) => `nav-link cart-nav-pill ${isActive ? 'active' : ''}`}
                  aria-label="Ir al carrito"
                >
                  <i className="bi bi-bag-heart-fill" />
                  <span>Carrito</span>
                  <span
                    key={lastAddedAt}
                    className={`cart-badge-count ${lastAddedAt > 0 ? 'cart-pop' : ''}`}
                  >
                    {totalUnits}
                  </span>
                </NavLink>
              </li>
            </ul>

            <div className="nav-account-corner d-flex align-items-center ms-lg-auto">
              {!user ? (
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <div className="theme-switcher" role="group" aria-label="Selector de tema">
                    <button
                      type="button"
                      className={`theme-pill-btn ${theme === 'original' ? 'is-active' : ''}`}
                      onClick={() => handleThemeChange('original')}
                    >
                      <i className="bi bi-sun-fill" />
                      <span>Claro</span>
                    </button>
                    <button
                      type="button"
                      className={`theme-pill-btn ${theme === 'christmas' ? 'is-active' : ''}`}
                      onClick={() => handleThemeChange('christmas')}
                    >
                      <i className="bi bi-snow2" />
                      <span>Navidad</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-terracotta px-3"
                    onClick={() => openAuthModal({ forCheckout: false })}
                  >
                    <i className="bi bi-person-circle me-1" />
                    Iniciar Sesión
                  </button>
                </div>
              ) : (
                <div className="d-flex align-items-center gap-2">
                  <span className="nav-dept-pill d-none d-lg-inline-flex" title="Departamento">
                    <i className="bi bi-geo-alt-fill" />
                    <span>{user.department || 'Santa Cruz'}</span>
                  </span>

                  <NotificationBell audience="cliente" />

                  <div className="position-relative" ref={dropdownRef}>
                    <button
                      type="button"
                      className="profile-avatar-btn"
                      onClick={() => setDropdownOpen((o) => !o)}
                      aria-expanded={dropdownOpen}
                      aria-label="Abrir menú de perfil"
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
                              {isAdmin && (
                                <span
                                  className="badge rounded-pill text-bg-danger"
                                  style={{ fontSize: '0.65rem' }}
                                >
                                  Admin
                                </span>
                              )}
                            </div>
                            <div className="small text-cocoa text-truncate mb-1">{user.email}</div>
                            <span className="profile-dept-badge">
                              <i className="bi bi-geo-alt-fill" />
                              <span>{user.department || 'Santa Cruz'}</span>
                            </span>
                          </div>
                        </div>

                        <div className="p-2 border-top">
                          <button
                            type="button"
                            className="profile-menu-item"
                            onClick={() => {
                              setDropdownOpen(false);
                              onOpenEditProfile();
                            }}
                          >
                            <i className="bi bi-person" />
                            <span>Mi Perfil</span>
                          </button>
                          <Link
                            to="/mis-pedidos"
                            className="profile-menu-item text-decoration-none"
                            onClick={() => setDropdownOpen(false)}
                          >
                            <i className="bi bi-box-seam" />
                            <span>Mis pedidos</span>
                            <span className="badge rounded-pill text-bg-warning text-dark ms-auto">
                              {myOrders.length}
                            </span>
                          </Link>
                          {isAdmin && (
                            <Link
                              to="/admin"
                              className="profile-menu-item text-decoration-none"
                              onClick={() => setDropdownOpen(false)}
                            >
                              <i className="bi bi-shield-lock text-terracotta" />
                              <span>Panel Administrador</span>
                            </Link>
                          )}
                        </div>

                        <div className="px-3 py-2 border-top">
                          <div className="small fw-semibold text-cocoa mb-2">Tema</div>
                          <div className="profile-theme-grid" role="group" aria-label="Cambiar tema">
                            <button
                              type="button"
                              className={`profile-theme-box ${theme === 'original' ? 'is-active' : ''}`}
                              onClick={() => handleThemeChange('original')}
                            >
                              <i className="bi bi-sun-fill" />
                              <span>Claro</span>
                            </button>
                            <button
                              type="button"
                              className={`profile-theme-box ${theme === 'christmas' ? 'is-active' : ''}`}
                              onClick={() => handleThemeChange('christmas')}
                            >
                              <i className="bi bi-snow2" />
                              <span>Navidad</span>
                            </button>
                          </div>
                        </div>

                        <div className="p-2 border-top">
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
              )}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
