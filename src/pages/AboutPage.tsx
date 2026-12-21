import { Link } from 'react-router-dom';

export function AboutPage() {
  return (
    <div className="py-5 bg-champagne-soft">
      <div className="container py-2">
        <div className="row align-items-center g-5">
          <div className="col-lg-5">
            <div className="about-img-frame">
              <img
                src="/assets/images/about-studio.png"
                alt="Mesa artesanal de formulación botánica BellaSkin con aceite de coco y tarros terracota"
              />
            </div>
          </div>

          <div className="col-lg-7">
            <span className="bella-eyebrow mb-2">Sobre Nosotros</span>
            <h1 className="display-6 fw-bold mb-3">
              Nacimos para simplificar el cuidado de la piel seca
            </h1>
            <p className="text-cocoa mb-4">
              <strong>BellaSkin</strong> surgió al notar un problema cotidiano: quienes sufren de
              resequedad facial terminaban comprando tres o cuatro frascos distintos para el rostro
              y los pómulos, acumulando plástico innecesario. Diseñamos una solución honesta y
              práctica: <strong>una crema con dos fórmulas en un mismo envase recargable</strong>,
              elaborada localmente con aceite de jojoba, aceite de coco, manteca de karité refinada
              y vitamina E.
            </p>

            <div className="row g-3 mb-4">
              <div className="col-md-6">
                <div className="mission-card h-100">
                  <h2 className="h5 fw-bold mb-2">
                    <i className="bi bi-bullseye text-terracotta me-2" />
                    Nuestra Misión
                  </h2>
                  <p className="small text-cocoa mb-0">
                    Brindar hidratación facial efectiva contra la resequedad mediante fórmulas
                    duales de aceite de jojoba, aceite de coco, manteca de karité refinada y
                    vitamina E, reduciendo residuos plásticos con envases recargables accesibles.
                  </p>
                </div>
              </div>
              <div className="col-md-6">
                <div className="vision-card h-100">
                  <h2 className="h5 fw-bold mb-2">
                    <i className="bi bi-eye text-terracotta me-2" />
                    Nuestra Visión
                  </h2>
                  <p className="small text-cocoa mb-0">
                    Consolidarnos como la marca referente en cosmética funcional 2 en 1 de nuestra
                    región, demostrando que el cuidado personal consciente puede ser simple, cercano
                    y sostenible.
                  </p>
                </div>
              </div>
            </div>

            <div className="row g-3 mb-4">
              {[
                { icon: 'bi-recycle', label: 'Recargable' },
                { icon: 'bi-heart-pulse', label: 'Anti-resequedad' },
                { icon: 'bi-layers-fill', label: 'Fórmula 2 en 1' },
                { icon: 'bi-patch-check', label: 'Hecha aquí' },
              ].map((item) => (
                <div key={item.label} className="col-6 col-sm-3">
                  <div className="bella-card p-3 text-center h-100">
                    <i className={`bi ${item.icon} fs-4 text-terracotta d-block mb-1`} />
                    <span className="small fw-bold">{item.label}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="d-flex flex-wrap gap-3 mobile-cta-group">
              <Link to="/productos" className="btn btn-terracotta">
                Explorar Productos
              </Link>
              <Link to="/contacto" className="btn btn-outline-terracotta">
                Contáctanos
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
