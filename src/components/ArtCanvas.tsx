import { useEffect, useRef } from 'react';
import { generateGeometry, drawArtwork } from '@/lib/artEngine';

interface ArtCanvasProps {
  seed: number;
  size: number;
  className?: string;
  animate?: boolean;
  animateDuration?: number;
}

export function ArtCanvas({
  seed,
  size,
  className,
  animate = false,
  animateDuration = 900,
}: ArtCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const geo = generateGeometry(seed);
    const start = performance.now();

    const render = (now: number) => {
      const t = animate
        ? Math.min(1, (now - start) / animateDuration)
        : 1;
      const eased = 1 - Math.pow(1 - t, 3);
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);
      drawArtwork(ctx, geo, size * (animate ? 0.9 + eased * 0.1 : 1));
      if (animate) {
        ctx.globalAlpha = eased;
      }
      ctx.restore();
      if (t < 1) {
        rafRef.current = requestAnimationFrame(render);
      }
    };

    rafRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafRef.current);
  }, [seed, size, animate, animateDuration]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: `min(100%, ${size}px)`, height: 'auto', aspectRatio: '1 / 1' }}
    />
  );
}
