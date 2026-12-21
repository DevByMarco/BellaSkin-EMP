import { Link } from 'react-router-dom';
import { STORE_CONFIG } from '@/lib/config';

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="footer-bellaskin pt-5 pb-4 mt-auto">
      <div className="container">
        <div className="row g-4 pb-4 border-bottom border-secondary border-opacity-25">
          <div className="col-lg-4">
            <div className="d-flex align-items-center gap-2 mb-3">
              <img src="/favicon.svg" alt="BellaSkin Logo" width={36} height={36} />
              <span className="fs-4 fw-bold font-serif text-white">
                Bella<span className="text-warning">Skin</span>
              </span>
            </div>
            <p className="small text-white-50 mb-3">
              Una crema. Dos cuidados. Cero envases de más. Fórmulas con aceite de jojoba, aceite
              de coco, manteca de karité refinada y vitamina E para proteger tu rostro y pómulos de
              la resequedad.
            </p>
            <p className="small text-warning mb-0">
              <i className="bi bi-info-circle me-1" />
              Haz una prueba de parche antes de usar.
            </p>
          </div>

          <div className="col-sm-6 col-lg-2">
            <h4 className="h6 text-white fw-bold mb-3">Navegación</h4>
            <ul className="list-unstyled small d-flex flex-column gap-2 mb-0">
              <li><Link to="/">Inicio</Link></li>
              <li><Link to="/productos">Productos</Link></li>
              <li><Link to="/nosotros">Sobre Nosotros</Link></li>
              <li><Link to="/contacto">Contacto</Link></li>
              <li><Link to="/carrito">Carrito</Link></li>
            </ul>
          </div>

          <div className="col-sm-6 col-lg-3">
            <h4 className="h6 text-white fw-bold mb-3">Contacto</h4>
            <ul className="list-unstyled small text-white-50 d-flex flex-column gap-2 mb-0">
              <li><i className="bi bi-geo-alt me-2 text-warning" />{STORE_CONFIG.address}</li>
              <li><i className="bi bi-telephone me-2 text-warning" />+{STORE_CONFIG.whatsappNumber}</li>
              <li><i className="bi bi-envelope me-2 text-warning" />{STORE_CONFIG.email}</li>
            </ul>
          </div>

          <div className="col-lg-3">
            <h4 className="h6 text-white fw-bold mb-3">Síguenos</h4>
            <div className="d-flex gap-2 mb-3">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="social-circle-link"
                aria-label="Instagram"
              >
                <i className="bi bi-instagram" />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="social-circle-link"
                aria-label="Facebook"
              >
                <i className="bi bi-facebook" />
              </a>
              <a
                href="https://tiktok.com"
                target="_blank"
                rel="noopener noreferrer"
                className="social-circle-link"
                aria-label="TikTok"
              >
                <i className="bi bi-tiktok" />
              </a>
              <a
                href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="social-circle-link"
                aria-label="WhatsApp"
              >
                <i className="bi bi-whatsapp" />
              </a>
            </div>
            <p className="small text-white-50 mb-0">
              Aceptamos QR, Transferencia Bancaria y Criptomonedas.
            </p>
          </div>
        </div>

        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center pt-3 small text-white-50">
          <span>&copy; {CURRENT_YEAR} BellaSkin. Todos los derechos reservados.</span>
          <span>Hecho con cuidado para tu piel y el planeta.</span>
        </div>
      </div>
    </footer>
  );
}
