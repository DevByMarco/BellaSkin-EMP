import { useEffect, useRef } from 'react';

export function ScrollProgressAndBackdrop() {
  const barRef = useRef<HTMLDivElement>(null);
  const blob1Ref = useRef<HTMLDivElement>(null);
  const blob2Ref = useRef<HTMLDivElement>(null);
  const blob3Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      const blobs = [blob1Ref.current, blob2Ref.current, blob3Ref.current];
      blobs.forEach((blob, idx) => {
        if (blob) {
          const speed = (idx + 1) * 0.04;
          blob.style.transform = `translate3d(0, ${(-window.scrollY * speed).toFixed(1)}px, 0)`;
        }
      });
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <div ref={barRef} className="scroll-progress-bar" aria-hidden="true" />
      <div className="organic-backdrop" aria-hidden="true">
        <div ref={blob1Ref} className="organic-blob organic-blob--top-right" />
        <div ref={blob2Ref} className="organic-blob organic-blob--mid-left" />
        <div ref={blob3Ref} className="organic-blob organic-blob--bottom-right" />
      </div>
    </>
  );
}
