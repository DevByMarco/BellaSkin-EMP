import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { JarScrollytelling } from '@/features/home/JarScrollytelling';
import { STORE_CONFIG } from '@/lib/config';

const HERO_SLIDES = [
  {
    image: '/assets/images/hero-duo-cream.png',
    alt: 'Envase dual recargable BellaSkin con crema anti-resequedad para rostro y pómulos',
    badge: 'Producto Estrella',
    title: 'Doble Cámara: Cara + Pómulos',
    desc: 'Dos texturas complementarias en un solo envase para hidratar sin saturar.',
  },
  {
    image: '/assets/images/hero-ingredients.png',
    alt: 'Ingredientes activos BellaSkin: aceite de jojoba, aceite de coco, manteca de karité refinada y vitamina E',
    badge: '4 Activos Clave',
    title: 'Jojoba, Coco, Karité y Vitamina E',
    desc: 'Nutrición profunda que restaura la barrera cutánea contra la resequedad.',
  },
  {
    image: '/assets/images/hero-refillable.png',
    alt: 'Sistema de cápsulas recargables ecológicas BellaSkin',
    badge: 'Cero Envases de Más',
    title: 'Sistema Eco-Recargable',
    desc: 'Conserva tu tarro terracota y reemplaza únicamente la cápsula interior.',
  },
];

export function HomePage() {
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[slideIdx];

  return (
    <>
      <section className="hero-section">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <div className="mb-3">
                <span className="bella-eyebrow">
                  <i className="bi bi-stars" />
                  Cuidado facial anti-resequedad 2 en 1
                </span>
              </div>

              <h1 className="hero-title mb-3">
                Una crema.
                <br />
                Dos cuidados.
                <br />
                <span className="text-terracotta">Cero envases de más.</span>
              </h1>

              <div className="d-flex flex-wrap gap-2 mb-4">
                <span className="bella-pill">
                  <i className="bi bi-arrow-repeat" /> Recargable
                </span>
                <span className="bella-pill">
                  <i className="bi bi-layers-half" /> 2 en 1
                </span>
                <span className="bella-pill">
                  <i className="bi bi-geo-alt-fill" /> Hecha aquí
                </span>
              </div>

              <p className="lead text-cocoa mb-4">
                Despídete de la tirantez y la resequedad. <strong>BellaSkin</strong> reúne en un
                mismo envase recargable <strong>dos fórmulas especializadas</strong> —una ligera
                para todo el rostro (cara) y otra de nutrición intensiva para los pómulos—
                potenciadas con <strong>aceite de jojoba</strong>, <strong>aceite de coco</strong>,{' '}
                <strong>manteca de karité refinada</strong> y <strong>vitamina E</strong>.
              </p>

              <div className="d-flex flex-wrap gap-3 align-items-center mb-3 hero-cta-group">
                <Link to="/productos" className="btn btn-terracotta btn-lg">
                  <i className="bi bi-bag-plus me-2" />
                  Descubrir Productos
                </Link>
                <a
                  href={`https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
                    'Hola BellaSkin, quisiera pedir mi muestra gratis 2 en 1.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-terracotta btn-lg"
                >
                  <i className="bi bi-whatsapp me-2" />
                  Pide tu muestra gratis por WhatsApp
                </a>
              </div>

              <p className="small text-cocoa mb-0">
                <i className="bi bi-shield-check text-terracotta me-1" />
                Haz una prueba de parche antes de usar. Apta para rutinas de día y noche.
              </p>
            </div>

            <div className="col-lg-6">
              <div className="position-relative">
                <div className="hero-carousel-card">
                  <img
                    src={currentSlide.image}
                    alt={currentSlide.alt}
                    className="hero-carousel-img"
                  />
                  <div className="hero-carousel-caption">
                    <span className="badge rounded-pill text-bg-warning text-dark mb-1">
                      {currentSlide.badge}
                    </span>
                    <h2 className="h5 text-white mb-1">{currentSlide.title}</h2>
                    <p className="small text-white-50 mb-0">{currentSlide.desc}</p>
                  </div>

                  <button
                    type="button"
                    className="carousel-control-prev"
                    onClick={() =>
                      setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                    }
                    aria-label="Anterior"
                  >
                    <span className="carousel-control-prev-icon" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="carousel-control-next"
                    onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
                    aria-label="Siguiente"
                  >
                    <span className="carousel-control-next-icon" aria-hidden="true" />
                  </button>

                  <div className="carousel-indicators mb-2">
                    {HERO_SLIDES.map((s, idx) => (
                      <button
                        key={s.title}
                        type="button"
                        className={idx === slideIdx ? 'active' : ''}
                        onClick={() => setSlideIdx(idx)}
                        aria-label={`Slide ${idx + 1}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="hero-float-badge d-none d-sm-flex align-items-center gap-3 mt-3">
                  <div className="formula-badge-icon flex-shrink-0">
                    <i className="bi bi-droplet-half" />
                  </div>
                  <div>
                    <div className="fw-bold small">2 Fórmulas en 1 Envase Recargable</div>
                    <div className="text-cocoa small">
                      Hidratación equilibrada para la cara + sellado nutritivo en pómulos.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="text-center mt-5 pt-2">
            <a href="#experiencia-scroll" className="hero-scroll-cue text-decoration-none">
              <span>Desliza para abrir el envase 2 en 1</span>
              <i className="bi bi-chevron-double-down" />
            </a>
          </div>
        </div>
      </section>

      <JarScrollytelling />

      <section className="py-5 bg-cream-soft border-top border-bottom">
        <div className="container">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: 720 }}>
            <span className="bella-eyebrow mb-2">Ciencia simple para piel seca</span>
            <h2 className="display-6 fw-bold mb-3">¿Por qué dos fórmulas en un mismo envase?</h2>
            <p className="text-cocoa mb-0">
              Tu rostro no tiene la misma necesidad en toda su superficie. La zona T y la cara
              requieren hidratación ligera, mientras que los pómulos se resecan primero y piden
              mayor nutrición.
            </p>
          </div>

          <div className="row g-4 mb-5">
            <div className="col-md-6">
              <div className="bella-card p-4 h-100">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <div className="formula-badge-icon">
                    <i className="bi bi-brightness-high" />
                  </div>
                  <div>
                    <span className="badge rounded-pill text-bg-light border text-terracotta mb-1">
                      Cámara 1
                    </span>
                    <h3 className="h4 mb-0">Fórmula Rostro Completo (Cara)</h3>
                  </div>
                </div>
                <p className="text-cocoa mb-3">
                  Emulsión sedosa de rápida absorción que hidrata de forma pareja frente, nariz,
                  mejillas y mentón sin dejar sensación grasa ni obstruir poros.
                </p>
                <ul className="list-unstyled small text-cocoa mb-0 d-flex flex-column gap-1">
                  <li>
                    <i className="bi bi-check2-circle text-terracotta me-2" />
                    Previene la descamación diaria
                  </li>
                  <li>
                    <i className="bi bi-check2-circle text-terracotta me-2" />
                    Ideal antes del protector solar o maquillaje
                  </li>
                </ul>
              </div>
            </div>

            <div className="col-md-6">
              <div className="bella-card p-4 h-100">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <div className="formula-badge-icon">
                    <i className="bi bi-gem" />
                  </div>
                  <div>
                    <span className="badge rounded-pill text-bg-light border text-terracotta mb-1">
                      Cámara 2
                    </span>
                    <h3 className="h4 mb-0">Fórmula Intensiva Pómulos</h3>
                  </div>
                </div>
                <p className="text-cocoa mb-3">
                  Bálsamo rico y confortable diseñado para la zona alta de los pómulos, donde el
                  viento, el frío y la exposición solar generan resequedad y pérdida de elasticidad.
                </p>
                <ul className="list-unstyled small text-cocoa mb-0 d-flex flex-column gap-1">
                  <li>
                    <i className="bi bi-check2-circle text-terracotta me-2" />
                    Efecto escudo y luminosidad natural
                  </li>
                  <li>
                    <i className="bi bi-check2-circle text-terracotta me-2" />
                    Suaviza líneas finas por deshidratación
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="row g-4 mb-5">
            <div className="col-sm-6 col-lg-3">
              <div className="bella-card p-4 text-center h-100">
                <div className="ingredient-icon-circle mx-auto mb-3">
                  <i className="bi bi-droplet-half" />
                </div>
                <h3 className="h5 mb-2">Aceite de Jojoba</h3>
                <p className="small text-cocoa mb-0">
                  Equilibra la hidratación facial con una textura ligera y sedosa similar a los
                  lípidos naturales de la piel, sin obstruir poros.
                </p>
              </div>
            </div>
            <div className="col-sm-6 col-lg-3">
              <div className="bella-card p-4 text-center h-100">
                <div className="ingredient-icon-circle mx-auto mb-3">
                  <i className="bi bi-droplet-fill" />
                </div>
                <h3 className="h5 mb-2">Aceite de Coco</h3>
                <p className="small text-cocoa mb-0">
                  Rico en ácidos grasos emolientes que suavizan asperezas al instante y ayudan a
                  sellar la hidratación diaria.
                </p>
              </div>
            </div>
            <div className="col-sm-6 col-lg-3">
              <div className="bella-card p-4 text-center h-100">
                <div className="ingredient-icon-circle mx-auto mb-3">
                  <i className="bi bi-stars" />
                </div>
                <h3 className="h5 mb-2">Manteca de Karité Refinada</h3>
                <p className="small text-cocoa mb-0">
                  Nutrición profunda y aterciopelada que calma la tirantez y protege las zonas más
                  secas como los pómulos.
                </p>
              </div>
            </div>
            <div className="col-sm-6 col-lg-3">
              <div className="bella-card p-4 text-center h-100">
                <div className="ingredient-icon-circle mx-auto mb-3">
                  <i className="bi bi-sun-fill" />
                </div>
                <h3 className="h5 mb-2">Vitamina E</h3>
                <p className="small text-cocoa mb-0">
                  Antioxidante esencial que favorece la reparación de la barrera cutánea y devuelve
                  vitalidad a las pieles resecas.
                </p>
              </div>
            </div>
          </div>

          <div className="bella-card p-4 p-md-5 text-center bg-champagne-soft">
            <h2 className="h3 fw-bold mb-2">¿Lista para probar tu fórmula 2 en 1?</h2>
            <p className="text-cocoa mb-4">
              Explora nuestro catálogo completo de cremas, cápsulas recargables y sérums o arma tu
              pedido por pasos.
            </p>
            <div className="d-flex flex-wrap justify-content-center gap-3 mobile-cta-group">
              <Link to="/productos" className="btn btn-terracotta btn-lg">
                <i className="bi bi-grid-fill me-2" />
                Ir a Productos
              </Link>
              <Link to="/carrito" className="btn btn-outline-terracotta btn-lg">
                <i className="bi bi-bag-heart me-2" />
                Ir al Carrito
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
