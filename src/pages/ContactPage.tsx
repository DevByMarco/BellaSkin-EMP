import { useState, type FormEvent } from 'react';
import { useSubmitContactMessage } from '@/hooks/useContactMessages';
import { STORE_CONFIG } from '@/lib/config';
import { useToastStore } from '@/stores/useToastStore';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Consulta de producto');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const submitMutation = useSubmitContactMessage();
  const showToast = useToastStore((s) => s.showToast);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      showToast('Por favor completa nombre, correo y mensaje.');
      return;
    }

    try {
      await submitMutation.mutateAsync({ name, email, subject, message });
      setName('');
      setEmail('');
      setMessage('');
      setSubmitted(true);
      showToast('Mensaje enviado y guardado con éxito.');
      window.setTimeout(() => setSubmitted(false), 6500);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al enviar el mensaje.');
    }
  };

  return (
    <div className="py-5 bg-cream-soft">
      <div className="container py-2">
        <div className="text-center mx-auto mb-5" style={{ maxWidth: 680 }}>
          <span className="bella-eyebrow mb-2">Hablemos</span>
          <h1 className="display-6 fw-bold mb-2">Contacto y Puntos de Atención</h1>
          <p className="text-cocoa mb-0">
            ¿Quieres asesoría sobre el cuidado para cara y pómulos, pedir tu muestra gratis o hacer
            un pedido al por mayor? Escríbenos.
          </p>
        </div>

        <div className="row g-4">
          <div className="col-lg-6">
            <div className="row g-3 mb-4">
              <div className="col-sm-6">
                <div className="bella-card p-3 h-100">
                  <i className="bi bi-geo-alt-fill text-terracotta fs-4 mb-2 d-block" />
                  <h2 className="h6 fw-bold mb-1">Dirección Física</h2>
                  <p className="small text-cocoa mb-0">{STORE_CONFIG.address}</p>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="bella-card p-3 h-100">
                  <i className="bi bi-telephone-fill text-terracotta fs-4 mb-2 d-block" />
                  <h2 className="h6 fw-bold mb-1">Teléfono / WhatsApp</h2>
                  <p className="small text-cocoa mb-0">{STORE_CONFIG.phoneDisplay}</p>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="bella-card p-3 h-100">
                  <i className="bi bi-envelope-fill text-terracotta fs-4 mb-2 d-block" />
                  <h2 className="h6 fw-bold mb-1">Correo Electrónico</h2>
                  <p className="small text-cocoa mb-0">{STORE_CONFIG.email}</p>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="bella-card p-3 h-100">
                  <i className="bi bi-clock-fill text-terracotta fs-4 mb-2 d-block" />
                  <h2 className="h6 fw-bold mb-1">Horarios</h2>
                  <p className="small text-cocoa mb-0">{STORE_CONFIG.schedule}</p>
                </div>
              </div>
            </div>

            <div className="map-wrapper">
              <iframe
                title="Ubicación de BellaSkin en Google Maps"
                src="https://www.google.com/maps?q=Av.%20San%20Mart%C3%ADn%2C%20Equipetrol%2C%20Santa%20Cruz%20de%20la%20Sierra%2C%20Bolivia&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>

          <div className="col-lg-6">
            <div className="bella-card p-4 h-100">
              <h2 className="h4 mb-3">Envíanos un mensaje</h2>
              <form onSubmit={(e) => void handleSubmit(e)}>
                <div className="mb-3">
                  <label htmlFor="contactName" className="form-label small fw-semibold">
                    Tu nombre *
                  </label>
                  <input
                    id="contactName"
                    type="text"
                    className="form-control"
                    placeholder="Ej. Camila Rojas"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="row g-3 mb-3">
                  <div className="col-sm-6">
                    <label htmlFor="contactEmail" className="form-label small fw-semibold">
                      Tu correo *
                    </label>
                    <input
                      id="contactEmail"
                      type="email"
                      className="form-control"
                      placeholder="camila@correo.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label htmlFor="contactSubject" className="form-label small fw-semibold">
                      Asunto
                    </label>
                    <select
                      id="contactSubject"
                      className="form-select"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                    >
                      <option value="Consulta de producto">Consulta sobre crema 2 en 1</option>
                      <option value="Muestra gratis">Solicitar muestra gratis</option>
                      <option value="Recargas">Información de recargas</option>
                      <option value="Distribuidores">Ventas por mayor</option>
                    </select>
                  </div>
                </div>
                <div className="mb-3">
                  <label htmlFor="contactMessage" className="form-label small fw-semibold">
                    Mensaje *
                  </label>
                  <textarea
                    id="contactMessage"
                    className="form-control"
                    rows={5}
                    placeholder="Cuéntanos sobre tu tipo de piel o cualquier duda sobre BellaSkin..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitMutation.isPending}
                  className="btn btn-terracotta w-100"
                >
                  <i className="bi bi-send-fill me-2" />
                  {submitMutation.isPending ? 'Enviando...' : 'Enviar mensaje'}
                </button>
              </form>

              {submitted && (
                <div className="alert alert-success mt-3 mb-0" role="alert">
                  <i className="bi bi-check-circle-fill me-2" />
                  ¡Gracias por escribirnos! Hemos registrado tu mensaje y nuestro equipo de
                  BellaSkin te responderá muy pronto.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
