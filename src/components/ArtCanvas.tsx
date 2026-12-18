import { useEffect, useRef } from 'react';
import { generateGeometry, drawArtwork } from '@/lib/artEngine';

interface ArtCanvasProps {
  seed: number;
  size: number;
  className?: string;
  animate?: boolean;
  animateDuration?: number;
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function ArtCanvas({
  seed,
  size,
  className,
  animate = false,
  animateDuration = 1600,
}: ArtCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const hasDrawnRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(size * dpr);

    // Keep a snapshot of whatever is on screen now, so the new artwork
    // can cross-fade over it instead of replacing it abruptly.
    let previous: HTMLCanvasElement | null = null;
    if (hasDrawnRef.current) {
      previous = document.createElement('canvas');
      previous.width = canvas.width;
      previous.height = canvas.height;
      previous.getContext('2d')?.drawImage(canvas, 0, 0);
    }

    canvas.width = px;
    canvas.height = px;

    // Render the new artwork once, off-screen. Each animation frame then only
    // composites it with a changing opacity (cheap, even on large screens).
    const art = document.createElement('canvas');
    art.width = px;
    art.height = px;
    const artCtx = art.getContext('2d');
    if (!artCtx) return;
    artCtx.scale(px / size, px / size);
    drawArtwork(artCtx, generateGeometry(seed), size);

    const start = performance.now();

    const render = (now: number) => {
      const t = animate ? Math.min(1, (now - start) / animateDuration) : 1;
      const eased = easeInOutCubic(t);

      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, px, px);
      if (previous && t < 1) {
        ctx.drawImage(previous, 0, 0, px, px);
      }
      ctx.globalAlpha = eased;
      ctx.drawImage(art, 0, 0);
      ctx.globalAlpha = 1;
      hasDrawnRef.current = true;

      if (t < 1) {
        rafRef.current = requestAnimationFrame(render);
      }
    };

    // First frame is drawn synchronously so the canvas never flashes blank
    // after being resized.
    render(start);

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
