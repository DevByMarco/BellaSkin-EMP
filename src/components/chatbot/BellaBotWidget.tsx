import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '@/hooks/useProducts';
import { STORE_CONFIG } from '@/lib/config';
import { formatMoney } from '@/lib/formatters';
import { useCartStore } from '@/stores/useCartStore';
import { useToastStore } from '@/stores/useToastStore';
import type { Product } from '@/types/database';

interface ChatMessage {
  id: number;
  sender: 'bot' | 'user';
  text?: string;
  kind?: 'welcome' | 'dual' | 'ingredients' | 'payment' | 'sample' | 'default';
}

const QUICK_REPLIES = [
  '¿Cómo funciona el 2 en 1?',
  'Ingredientes y resequedad',
  'Métodos de pago y envío',
  'Quiero pedir muestra gratis',
];

function classifyReply(query: string): ChatMessage['kind'] {
  const q = query.toLowerCase();
  if (
    q.includes('2 en 1') ||
    q.includes('fórmula') ||
    q.includes('formula') ||
    q.includes('pómulo') ||
    q.includes('pomulo') ||
    q.includes('cara')
  ) {
    return 'dual';
  }
  if (
    q.includes('ingrediente') ||
    q.includes('jojoba') ||
    q.includes('karité') ||
    q.includes('karite') ||
    q.includes('manteca') ||
    q.includes('coco') ||
    q.includes('vitamina') ||
    q.includes('resequedad') ||
    q.includes('seca')
  ) {
    return 'ingredients';
  }
  if (
    q.includes('pago') ||
    q.includes('qr') ||
    q.includes('transferencia') ||
    q.includes('cripto') ||
    q.includes('envío') ||
    q.includes('envio')
  ) {
    return 'payment';
  }
  if (q.includes('muestra') || q.includes('whatsapp') || q.includes('gratis')) {
    return 'sample';
  }
  return 'default';
}

export function BellaBotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, sender: 'bot', kind: 'welcome' },
  ]);
  const msgEndRef = useRef<HTMLDivElement>(null);

  const { data: products = [] } = useProducts();
  const addProduct = useCartStore((s) => s.addProduct);
  const showToast = useToastStore((s) => s.showToast);

  const starProduct: Product | undefined =
    products.find((p) => p.slug === 'crema-2en1-estrella') ?? products[0];

  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendQuery = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const userId = Date.now();
    setMessages((prev) => [...prev, { id: userId, sender: 'user', text: clean }]);
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { id: userId + 1, sender: 'bot', kind: classifyReply(clean) },
      ]);
    }, 220);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendQuery(input);
    setInput('');
  };

  const handleQuickAddStar = () => {
    if (!starProduct) return;
    const res = addProduct(starProduct);
    showToast(res.ok ? `"${starProduct.name}" añadido al carrito.` : res.reason ?? 'Sin stock.');
  };

  return (
    <div className="chatbot-container">
      {open && (
        <div className="chatbot-window" role="dialog" aria-label="Asistente virtual BellaBot">
          <div className="chatbot-header">
            <div className="d-flex align-items-center gap-2">
              <img src="/favicon.svg" alt="BellaBot" width={28} height={28} />
              <div>
                <div className="fw-bold small lh-1">BellaBot IA</div>
                <div className="text-white-50" style={{ fontSize: '0.72rem' }}>
                  Asesora de piel BellaSkin
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm text-white p-1 border-0"
              onClick={() => setOpen(false)}
              aria-label="Cerrar chat"
            >
              <i className="bi bi-x-lg" />
            </button>
          </div>

          <div className="chatbot-messages">
            {messages.map((m) => {
              if (m.sender === 'user') {
                return (
                  <div key={m.id} className="chat-msg chat-msg--user">
                    {m.text}
                  </div>
                );
              }
              return (
                <div key={m.id} className="chat-msg chat-msg--bot">
                  {m.kind === 'welcome' && (
                    <>
                      ¡Hola! Soy <strong>BellaBot</strong>. Pregúntame cómo nuestra crema{' '}
                      <strong>2 en 1</strong> combate la resequedad en rostro y pómulos, sobre sus
                      ingredientes o cómo comprar.
                    </>
                  )}
                  {m.kind === 'dual' && (
                    <>
                      ¡Excelente pregunta! Nuestra <strong>Crema Dual 2 en 1</strong> trae{' '}
                      <strong>dos fórmulas en un mismo envase recargable</strong>:
                      <br />• <strong>Rostro (Cara):</strong> textura ligera que hidrata sin sensación pesada.
                      <br />• <strong>Pómulos:</strong> bálsamo más nutritivo para esa zona que se reseca más.
                      {starProduct && (
                        <div className="mt-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-terracotta py-1 px-2"
                            disabled={starProduct.stock <= 0}
                            onClick={handleQuickAddStar}
                          >
                            {starProduct.stock > 0
                              ? `+ Añadir Crema 2 en 1 (${formatMoney(starProduct.price)})`
                              : 'Temporalmente agotado'}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                  {m.kind === 'ingredients' && (
                    <>
                      Nuestras fórmulas combaten la <strong>resequedad de la piel</strong> con cuatro activos clave:
                      <br />• <strong>Aceite de jojoba:</strong> hidratación equilibrada sin sensación grasa.
                      <br />• <strong>Aceite de coco:</strong> suaviza asperezas y sella la humedad.
                      <br />• <strong>Manteca de karité refinada:</strong> nutrición intensa para pómulos y zonas secas.
                      <br />• <strong>Vitamina E:</strong> antioxidante que protege y repara la barrera cutánea.
                      <br />
                      <span className="text-cocoa">Tip: haz siempre una prueba de parche antes de usar.</span>
                    </>
                  )}
                  {m.kind === 'payment' && (
                    <>
                      Aceptamos <strong>Pago QR</strong>, <strong>Transferencia Bancaria</strong> y{' '}
                      <strong>Criptomonedas (USDT, USDC, BTC, ETH)</strong> en{' '}
                      <Link
                        to="/carrito"
                        onClick={() => setOpen(false)}
                        className="fw-bold text-terracotta"
                      >
                        Carrito
                      </Link>
                      .
                      <br />
                      Envío estándar <strong>gratis</strong> desde{' '}
                      {formatMoney(STORE_CONFIG.freeShippingThreshold)}.
                    </>
                  )}
                  {m.kind === 'sample' && (
                    <>
                      ¡Pide tu <strong>muestra gratis</strong> directo por WhatsApp!
                      <div className="mt-2">
                        <a
                          href={`https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
                            'Hola BellaSkin, quiero pedir mi muestra gratis.'
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm btn-outline-terracotta py-1 px-2"
                        >
                          <i className="bi bi-whatsapp me-1" />
                          Pedir muestra por WhatsApp
                        </a>
                      </div>
                    </>
                  )}
                  {m.kind === 'default' && (
                    <>
                      Puedo ayudarte con dudas sobre nuestra <strong>crema 2 en 1 (cara y pómulos)</strong>,
                      ingredientes (aceite de jojoba, aceite de coco, manteca de karité refinada y vitamina E),
                      recargas o métodos de pago (QR, transferencia y cripto).
                    </>
                  )}
                </div>
              );
            })}
            <div ref={msgEndRef} />
          </div>

          <div className="chat-quick-replies" aria-label="Preguntas rápidas">
            {QUICK_REPLIES.map((q) => (
              <button key={q} type="button" className="chat-chip" onClick={() => sendQuery(q)}>
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="p-2 bg-white border-top d-flex gap-2">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Pregúntame sobre tu piel..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn btn-terracotta btn-sm px-3" aria-label="Enviar">
              <i className="bi bi-send-fill" />
            </button>
          </form>
        </div>
      )}

      {!open && (
        <button
          type="button"
          className="chatbot-toggle-btn"
          onClick={() => setOpen(true)}
          aria-label="Abrir asistente BellaBot"
        >
          <i className="bi bi-chat-dots-fill fs-5" />
          <span className="d-none d-lg-inline">¿Dudas? Chatea con BellaBot</span>
        </button>
      )}
    </div>
  );
}
