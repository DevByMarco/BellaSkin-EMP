import { useMemo, type CSSProperties } from 'react';
import { useThemeStore } from '@/stores/useThemeStore';

interface Flake {
  id: number;
  glyph: string;
  left: string;
  fontSize: string;
  opacity: number;
  duration: string;
  delay: string;
  drift: string;
}

export function Snowfall() {
  const theme = useThemeStore((s) => s.theme);

  const flakes = useMemo<Flake[]>(() => {
    const glyphs = ['❄', '❅', '✦', '•'];
    return Array.from({ length: 26 }, (_, i) => ({
      id: i,
      glyph: glyphs[i % glyphs.length],
      left: `${((i * 37.3 + 7) % 100).toFixed(2)}%`,
      fontSize: `${(10 + ((i * 5.7) % 11)).toFixed(1)}px`,
      opacity: Number((0.45 + ((i * 0.19) % 0.45)).toFixed(2)),
      duration: `${(8 + ((i * 3.1) % 9)).toFixed(2)}s`,
      delay: `${(-((i * 2.3) % 10)).toFixed(2)}s`,
      drift: `${(-36 + ((i * 19) % 72)).toFixed(0)}px`,
    }));
  }, []);

  if (theme !== 'christmas') return null;

  return (
    <div className="snow-container" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snowflake"
          style={
            {
              left: f.left,
              fontSize: f.fontSize,
              opacity: f.opacity,
              animationDuration: f.duration,
              animationDelay: f.delay,
              '--snow-drift': f.drift,
            } as CSSProperties
          }
        >
          {f.glyph}
        </span>
      ))}
    </div>
  );
}
