import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '@/hooks/useProducts';
import { useCartStore } from '@/stores/useCartStore';
import { useToastStore } from '@/stores/useToastStore';

const CHAPTERS = [
  {
    eyebrow: '01 · Diseño Dual',
    title: 'Un solo tarro. Precisión en cada detalle.',
    body: 'Por fuera, un envase compacto y elegante en cerámica terracota. Por dentro, ingeniería cosmética pensada para eliminar frascos innecesarios en tu rutina diaria.',
    dotLabel: '1. Tarro',
  },
  {
    eyebrow: '02 · Apertura Fluida',
    title: 'Se abre para revelar dos cuidados distintos.',
    body: 'Al girar el anillo dorado se descubre una cámara dividida con exactitud: no toda tu cara necesita la misma densidad de hidratación ni el mismo nivel de emoliencia.',
    dotLabel: '2. Apertura',
  },
  {
    eyebrow: '03 · Fórmulas + Activos',
    title: 'Cara ligera. Pómulos nutridos. Cero resequedad.',
    body: 'Cámara 1 (Cara) hidrata sin pesadez; Cámara 2 (Pómulos) crea un escudo nutritivo donde la piel más se reseca, uniendo Aceite de Jojoba, Aceite de Coco, Manteca de Karité Refinada y Vitamina E.',
    dotLabel: '3. 2 Fórmulas',
  },
  {
    eyebrow: '04 · Cero Envases de Más',
    title: 'Cambia solo la cápsula. Conserva tu tarro.',
    body: 'Cuando termines tus dos fórmulas, retira el Eco-Pod recargable y coloca uno nuevo en segundos. Menos plástico, más ahorro en cada recarga.',
    dotLabel: '4. Recargable',
  },
] as const;

export function JarScrollytelling() {
  const [activeIdx, setActiveIdx] = useState(0);
  const trackRef = useRef<HTMLElement>(null);
  const jarStageRef = useRef<HTMLDivElement>(null);
  const jarBaseRef = useRef<HTMLDivElement>(null);
  const jarPodRef = useRef<HTMLDivElement>(null);
  const jarLeftRef = useRef<HTMLDivElement>(null);
  const jarRightRef = useRef<HTMLDivElement>(null);
  const jarRingRef = useRef<HTMLDivElement>(null);
  const jarLidRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const orbJojobaRef = useRef<HTMLDivElement>(null);
  const orbCoconutRef = useRef<HTMLDivElement>(null);
  const orbSheaRef = useRef<HTMLDivElement>(null);
  const orbVitERef = useRef<HTMLDivElement>(null);
  const calloutLeftRef = useRef<HTMLDivElement>(null);
  const calloutRightRef = useRef<HTMLDivElement>(null);
  const calloutRefillRef = useRef<HTMLDivElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);
  const activeIdxRef = useRef(0);

  const { data: products = [] } = useProducts();
  const addProduct = useCartStore((s) => s.addProduct);
  const showToast = useToastStore((s) => s.showToast);

  const starProduct = products.find((p) => p.slug === 'crema-2en1-estrella') ?? products[0];

  const handleAddStar = () => {
    if (!starProduct) return;
    const res = addProduct(starProduct);
    showToast(res.ok ? `"${starProduct.name}" añadido al carrito.` : res.reason ?? 'Sin stock.');
  };

  const jumpToStage = (idx: number) => {
    const track = trackRef.current;
    if (!track) return;
    const midpoints = [0.06, 0.36, 0.62, 0.92];
    const maxDist = Math.max(1, track.offsetHeight - window.innerHeight);
    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const targetY = trackTop + maxDist * (midpoints[idx] ?? 0);
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
    const rangeProgress = (p: number, start: number, end: number) =>
      clamp((p - start) / (end - start));
    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let targetProgress = prefersReduced ? 0.62 : 0;
    let currentProgress = targetProgress;
    let rafId: number | null = null;

    const applyFrame = (p: number) => {
      const intro = easeOutCubic(rangeProgress(p, 0, 0.24));
      const open = easeInOutCubic(rangeProgress(p, 0.2, 0.5));
      const splitIn = easeInOutCubic(rangeProgress(p, 0.45, 0.68));
      const splitOut = easeInOutCubic(rangeProgress(p, 0.74, 0.88));
      const split = clamp(splitIn - splitOut * 0.85, 0, 1);
      const refill = easeInOutCubic(rangeProgress(p, 0.72, 0.96));

      const isMobile = window.innerWidth < 992;
      const stageScale = 0.88 + intro * 0.14 - refill * 0.04;
      if (jarStageRef.current) {
        const mobileScale = isMobile ? 0.68 : 1;
        jarStageRef.current.style.transform = `scale(${(stageScale * mobileScale).toFixed(3)})`;
      }

      if (jarLidRef.current) {
        const lidLift = isMobile ? 74 : 100;
        const lidY = -open * lidLift - refill * (isMobile ? 10 : 14);
        const lidRot = -open * 8;
        jarLidRef.current.style.transform = `translate3d(0, ${lidY.toFixed(1)}px, 0) rotate(${lidRot.toFixed(2)}deg)`;
        jarLidRef.current.style.opacity = (1 - refill * 0.35).toFixed(3);
      }

      if (jarRingRef.current) {
        const ringY = -open * 50;
        const ringScale = 1 + open * 0.04;
        jarRingRef.current.style.transform = `translate3d(0, ${ringY.toFixed(1)}px, 0) scale(${ringScale.toFixed(3)})`;
        jarRingRef.current.style.opacity = (1 - refill * 0.45).toFixed(3);
      }

      if (jarLeftRef.current) {
        const lx = -split * 42;
        const ly = -split * 36 - refill * 48;
        jarLeftRef.current.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) rotate(${(-split * 6).toFixed(2)}deg)`;
      }

      if (jarRightRef.current) {
        const rx = split * 42;
        const ry = -split * 36 - refill * 48;
        jarRightRef.current.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) rotate(${(split * 6).toFixed(2)}deg)`;
      }

      if (jarPodRef.current) {
        jarPodRef.current.style.transform = `translate3d(0, ${(-refill * 58).toFixed(1)}px, 0)`;
      }
      if (jarBaseRef.current) {
        jarBaseRef.current.style.transform = `translate3d(0, ${(refill * 30).toFixed(1)}px, 0)`;
      }
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = (0.55 + open * 0.45).toFixed(2);
      }

      const orbVis = clamp(split * 1.25 * (1 - refill * 2.2), 0, 1);
      const orbY = (1 - orbVis) * 14;
      const orbScale = (0.85 + orbVis * 0.15).toFixed(3);

      if (orbJojobaRef.current) {
        orbJojobaRef.current.style.opacity = orbVis.toFixed(3);
        orbJojobaRef.current.style.transform = `translate3d(0, ${orbY.toFixed(1)}px, 0) scale(${orbScale})`;
      }
      if (orbCoconutRef.current) {
        orbCoconutRef.current.style.opacity = orbVis.toFixed(3);
        orbCoconutRef.current.style.transform = `translate3d(0, ${(orbY - orbVis * 5).toFixed(1)}px, 0) scale(${orbScale})`;
      }
      if (orbSheaRef.current) {
        orbSheaRef.current.style.opacity = orbVis.toFixed(3);
        orbSheaRef.current.style.transform = `translate3d(0, ${(orbY - orbVis * 5).toFixed(1)}px, 0) scale(${orbScale})`;
      }
      if (orbVitERef.current) {
        orbVitERef.current.style.opacity = orbVis.toFixed(3);
        orbVitERef.current.style.transform = `translate3d(0, ${orbY.toFixed(1)}px, 0) scale(${orbScale})`;
      }

      calloutLeftRef.current?.classList.toggle('is-visible', split > 0.35);
      calloutRightRef.current?.classList.toggle('is-visible', split > 0.35);
      calloutRefillRef.current?.classList.toggle('is-visible', refill > 0.46);

      if (progressFillRef.current) {
        progressFillRef.current.style.width = `${(p * 100).toFixed(1)}%`;
      }
      if (scrollHintRef.current) {
        scrollHintRef.current.style.opacity = p > 0.12 ? '0' : '1';
      }

      const nextIdx = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3;
      if (nextIdx !== activeIdxRef.current) {
        activeIdxRef.current = nextIdx;
        setActiveIdx(nextIdx);
      }
    };

    if (prefersReduced) {
      applyFrame(0.62);
      return;
    }

    const tick = () => {
      currentProgress += (targetProgress - currentProgress) * 0.14;
      if (Math.abs(targetProgress - currentProgress) < 0.0005) {
        currentProgress = targetProgress;
        applyFrame(currentProgress);
        rafId = null;
        return;
      }
      applyFrame(currentProgress);
      rafId = requestAnimationFrame(tick);
    };

    const updateTarget = () => {
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      targetProgress = clamp(-track.getBoundingClientRect().top / scrollable, 0, 1);
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('scroll', updateTarget, { passive: true });
    window.addEventListener('resize', updateTarget, { passive: true });
    updateTarget();
    applyFrame(currentProgress);

    return () => {
      window.removeEventListener('scroll', updateTarget);
      window.removeEventListener('resize', updateTarget);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      id="experiencia-scroll"
      ref={trackRef}
      className="apple-scroll-track"
      aria-label="Experiencia interactiva del envase BellaSkin 2 en 1"
    >
      <div className="apple-sticky-stage">
        <div ref={spotlightRef} className="apple-stage-spotlight" aria-hidden="true" />

        <div className="container h-100 d-flex flex-column justify-content-center py-3 py-lg-4 position-relative">
          <div className="row align-items-center g-4 g-lg-5 w-100 mx-auto">
            <div className="col-lg-6 d-flex justify-content-center">
              <div ref={jarStageRef} className="jar-stage">
                <div className="jar-orbs" aria-hidden="true">
                  <div ref={orbJojobaRef} className="jar-orb">
                    <i className="bi bi-droplet-half text-warning" />
                    <span>Jojoba</span>
                  </div>
                  <div ref={orbCoconutRef} className="jar-orb">
                    <i className="bi bi-droplet-fill text-info" />
                    <span>Coco</span>
                  </div>
                  <div ref={orbSheaRef} className="jar-orb">
                    <i className="bi bi-stars text-warning" />
                    <span>Karité</span>
                  </div>
                  <div ref={orbVitERef} className="jar-orb">
                    <i className="bi bi-sun-fill text-warning" />
                    <span>Vitamina E</span>
                  </div>
                </div>

                <div className="jar-callouts" aria-hidden="true">
                  <div ref={calloutLeftRef} className="jar-callout jar-callout--left">
                    <span className="dot" />
                    <div>
                      <strong>Cámara 1: Rostro</strong>
                      <small>Hidratación ligera diaria</small>
                    </div>
                  </div>
                  <div ref={calloutRightRef} className="jar-callout jar-callout--right">
                    <span className="dot" />
                    <div>
                      <strong>Cámara 2: Pómulos</strong>
                      <small>Bálsamo anti-resequedad</small>
                    </div>
                  </div>
                  <div ref={calloutRefillRef} className="jar-callout jar-callout--refill">
                    <span className="dot dot--gold" />
                    <div>
                      <strong>Eco-Pod Recargable</strong>
                      <small>Reemplaza solo la cápsula</small>
                    </div>
                  </div>
                </div>

                <div ref={jarBaseRef} className="jar-layer jar-layer--base">
                  <svg viewBox="0 0 320 220" className="w-100 h-100" aria-hidden="true">
                    <defs>
                      <linearGradient id="terracottaBodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#7E3923" />
                        <stop offset="22%" stopColor="#B05739" />
                        <stop offset="48%" stopColor="#CA6E4E" />
                        <stop offset="82%" stopColor="#9B472B" />
                        <stop offset="100%" stopColor="#6F311D" />
                      </linearGradient>
                      <linearGradient id="terracottaRimGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#4A2013" />
                        <stop offset="100%" stopColor="#2E130B" />
                      </linearGradient>
                      <radialGradient id="jarGroundShadow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="rgba(0,0,0,0.55)" />
                        <stop offset="100%" stopColor="rgba(0,0,0,0)" />
                      </radialGradient>
                    </defs>
                    <ellipse cx="160" cy="202" rx="126" ry="15" fill="url(#jarGroundShadow)" />
                    <path
                      d="M 46 58 L 274 58 L 266 172 Q 264 196 160 198 Q 56 196 54 172 Z"
                      fill="url(#terracottaBodyGrad)"
                    />
                    <ellipse
                      cx="160"
                      cy="58"
                      rx="114"
                      ry="22"
                      fill="url(#terracottaRimGrad)"
                      stroke="#D98B6E"
                      strokeWidth="2"
                    />
                    <path
                      d="M 160 105 C 160 105 174 122 174 132 A 14 14 0 0 1 146 132 C 146 122 160 105 160 105 Z"
                      fill="#FAF4EA"
                      opacity="0.9"
                    />
                    <path
                      d="M 78 78 Q 80 140 86 178"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="5"
                      strokeLinecap="round"
                      opacity="0.16"
                    />
                  </svg>
                </div>

                <div ref={jarPodRef} className="jar-layer jar-layer--pod">
                  <svg viewBox="0 0 320 220" className="w-100 h-100" aria-hidden="true">
                    <defs>
                      <linearGradient id="podBodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#DFD2C0" />
                        <stop offset="28%" stopColor="#FAF4EA" />
                        <stop offset="65%" stopColor="#FFFDF9" />
                        <stop offset="100%" stopColor="#D7C7B2" />
                      </linearGradient>
                      <linearGradient id="goldBandGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#A87A1D" />
                        <stop offset="35%" stopColor="#F2C864" />
                        <stop offset="65%" stopColor="#E0AC40" />
                        <stop offset="100%" stopColor="#9A6E18" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 60 66 L 260 66 L 252 164 Q 248 182 160 184 Q 72 182 68 164 Z"
                      fill="url(#podBodyGrad)"
                    />
                    <path d="M 60 66 L 260 66 L 259 78 L 61 78 Z" fill="url(#goldBandGrad)" />
                    <ellipse
                      cx="160"
                      cy="66"
                      rx="100"
                      ry="18"
                      fill="#EFE4D3"
                      stroke="#E0AC40"
                      strokeWidth="2.5"
                    />
                    <line
                      x1="160"
                      y1="48"
                      x2="160"
                      y2="84"
                      stroke="#B05739"
                      strokeWidth="2.5"
                      opacity="0.45"
                    />
                    <path
                      d="M 142 128 A 18 18 0 1 1 176 135"
                      fill="none"
                      stroke="#E0AC40"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <polygon points="179,138 169,135 177,127" fill="#E0AC40" />
                  </svg>
                </div>

                <div ref={jarLeftRef} className="jar-layer jar-layer--chamber-left">
                  <svg viewBox="0 0 320 220" className="w-100 h-100" aria-hidden="true">
                    <defs>
                      <radialGradient id="faceCreamGrad" cx="40%" cy="35%" r="65%">
                        <stop offset="0%" stopColor="#FFFFFF" />
                        <stop offset="70%" stopColor="#FAF4EA" />
                        <stop offset="100%" stopColor="#E8DACA" />
                      </radialGradient>
                    </defs>
                    <path
                      d="M 66 66 Q 112 48 158 51 L 158 148 Q 108 150 72 138 Z"
                      fill="url(#faceCreamGrad)"
                      stroke="#E6D8C7"
                      strokeWidth="1.5"
                    />
                    <path d="M 74 65 Q 114 40 154 55 Q 125 68 74 65 Z" fill="#FFFFFF" />
                    <text x="115" y="103" textAnchor="middle" fill="#665449" fontSize="11" fontWeight="700">
                      CARA
                    </text>
                  </svg>
                </div>

                <div ref={jarRightRef} className="jar-layer jar-layer--chamber-right">
                  <svg viewBox="0 0 320 220" className="w-100 h-100" aria-hidden="true">
                    <defs>
                      <radialGradient id="cheekBalmGrad" cx="55%" cy="35%" r="65%">
                        <stop offset="0%" stopColor="#FFF4DA" />
                        <stop offset="65%" stopColor="#F4DA9B" />
                        <stop offset="100%" stopColor="#E0AC40" />
                      </radialGradient>
                    </defs>
                    <path
                      d="M 162 51 Q 208 48 254 66 L 248 138 Q 212 150 162 148 Z"
                      fill="url(#cheekBalmGrad)"
                      stroke="#D89E2E"
                      strokeWidth="1.5"
                    />
                    <path d="M 166 55 Q 206 40 246 65 Q 198 68 166 55 Z" fill="#FFF8E8" />
                    <text x="205" y="103" textAnchor="middle" fill="#2E221B" fontSize="11" fontWeight="700">
                      PÓMULOS
                    </text>
                  </svg>
                </div>

                <div ref={jarRingRef} className="jar-layer jar-layer--ring">
                  <svg viewBox="0 0 320 220" className="w-100 h-100" aria-hidden="true">
                    <ellipse
                      cx="160"
                      cy="60"
                      rx="111"
                      ry="20"
                      fill="none"
                      stroke="url(#goldBandGrad)"
                      strokeWidth="7"
                    />
                  </svg>
                </div>

                <div ref={jarLidRef} className="jar-layer jar-layer--lid">
                  <svg viewBox="0 0 320 220" className="w-100 h-100" aria-hidden="true">
                    <defs>
                      <linearGradient id="lidSideGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#D7C8B6" />
                        <stop offset="28%" stopColor="#FAF4EA" />
                        <stop offset="68%" stopColor="#FFFFFF" />
                        <stop offset="100%" stopColor="#C8B6A1" />
                      </linearGradient>
                      <radialGradient id="lidTopGrad" cx="45%" cy="35%" r="65%">
                        <stop offset="0%" stopColor="#FFFFFF" />
                        <stop offset="65%" stopColor="#FAF4EA" />
                        <stop offset="100%" stopColor="#E1D2C0" />
                      </radialGradient>
                    </defs>
                    <path
                      d="M 44 36 L 276 36 L 276 58 Q 276 74 160 76 Q 44 74 44 58 Z"
                      fill="url(#lidSideGrad)"
                    />
                    <ellipse
                      cx="160"
                      cy="36"
                      rx="116"
                      ry="22"
                      fill="url(#lidTopGrad)"
                      stroke="#E0AC40"
                      strokeWidth="2"
                    />
                    <ellipse
                      cx="160"
                      cy="36"
                      rx="88"
                      ry="13"
                      fill="none"
                      stroke="#B05739"
                      strokeWidth="1.5"
                      opacity="0.35"
                    />
                    <text
                      x="160"
                      y="40"
                      textAnchor="middle"
                      fill="#2E221B"
                      fontSize="13"
                      fontWeight="800"
                      fontFamily="Georgia, serif"
                    >
                      BellaSkin · 2 en 1
                    </text>
                  </svg>
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="apple-story-box">
                <div className="d-flex align-items-center gap-3 mb-4">
                  <div className="apple-progress-track flex-grow-1">
                    <div ref={progressFillRef} className="apple-progress-fill" />
                  </div>
                  <span className="small fw-bold text-warning">0{activeIdx + 1} / 04</span>
                </div>

                <div className="apple-chapters-stack">
                  {CHAPTERS.map((ch, idx) => (
                    <article
                      key={ch.eyebrow}
                      className={`apple-chapter ${idx === activeIdx ? 'is-active' : ''}`}
                    >
                      <span className="apple-chapter-eyebrow">{ch.eyebrow}</span>
                      <h2 className="display-6 fw-bold text-white mb-3">{ch.title}</h2>
                      <p className="text-white-50 lead mb-3">{ch.body}</p>

                      {idx === 0 && (
                        <div className="d-flex flex-wrap gap-2">
                          <span className="bella-pill">
                            <i className="bi bi-layers-half" /> 2 Fórmulas en 1
                          </span>
                          <span className="bella-pill">
                            <i className="bi bi-shield-check" /> Sellado Hermético
                          </span>
                        </div>
                      )}
                      {idx === 1 && (
                        <p className="small text-warning mb-0">
                          <i className="bi bi-arrow-up-circle me-1" />
                          Sigue deslizando para separar ambas fórmulas.
                        </p>
                      )}
                      {idx === 2 && (
                        <div className="row g-2 small text-white-50">
                          <div className="col-6 col-sm-3">
                            <i className="bi bi-droplet-half text-warning me-1" />
                            Jojoba
                          </div>
                          <div className="col-6 col-sm-3">
                            <i className="bi bi-droplet-fill text-warning me-1" />
                            Coco
                          </div>
                          <div className="col-6 col-sm-3">
                            <i className="bi bi-stars text-warning me-1" />
                            Karité
                          </div>
                          <div className="col-6 col-sm-3">
                            <i className="bi bi-sun-fill text-warning me-1" />
                            Vitamina E
                          </div>
                        </div>
                      )}
                      {idx === 3 && (
                        <div className="d-flex flex-wrap gap-3">
                          <button
                            type="button"
                            className="btn btn-terracotta"
                            onClick={handleAddStar}
                            disabled={!starProduct || starProduct.stock <= 0}
                          >
                            <i className="bi bi-bag-plus me-2" />
                            Añadir Crema 2 en 1 al carrito
                          </button>
                          <Link to="/productos" className="btn btn-outline-light rounded-pill px-4">
                            Ver todo el catálogo
                          </Link>
                        </div>
                      )}
                    </article>
                  ))}
                </div>

                <div className="d-flex flex-wrap gap-2 mt-4 pt-3 border-top border-white border-opacity-10">
                  {CHAPTERS.map((ch, idx) => (
                    <button
                      key={ch.dotLabel}
                      type="button"
                      className={`apple-dot-btn ${idx === activeIdx ? 'is-active' : ''}`}
                      onClick={() => jumpToStage(idx)}
                    >
                      {ch.dotLabel}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div ref={scrollHintRef} className="apple-scroll-hint d-none d-lg-flex">
            <span>Desliza suavemente</span>
            <i className="bi bi-mouse" />
          </div>
        </div>
      </div>
    </section>
  );
}
