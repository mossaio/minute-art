import { getPalette, type Palette } from './palette';

export type ShapeKind = 'circle' | 'arc' | 'line' | 'ring' | 'triangle' | 'poly';

interface SeededRandom {
  next(): number;
  range(min: number, max: number): number;
  int(min: number, max: number): number;
  pick<T>(arr: T[]): T;
  chance(p: number): boolean;
}

function createRng(seed: number): SeededRandom {
  let s = (seed | 0) || 1;
  const next = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  return {
    next,
    range: (min, max) => min + next() * (max - min),
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    pick: <T,>(arr: T[]) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
  };
}

export interface ArtworkGeometry {
  palette: Palette;
  shapes: DrawnShape[];
  aspect: number;
}

export interface DrawnShape {
  kind: ShapeKind;
  x: number;
  y: number;
  r: number;
  a: number;
  a2: number;
  sides: number;
  stroke: string;
  fill: string | null;
  width: number;
  alpha: number;
}

/**
 * Generates the geometry for an artwork from a numeric seed.
 * Time-based seeds keep the composition evolving minute to minute.
 */
export function generateGeometry(seed: number): ArtworkGeometry {
  const rng = createRng(seed);
  const palette = getPalette(seed);
  const shapes: DrawnShape[] = [];

  const ringCount = rng.int(2, 4);
  const baseAngle = rng.range(0, Math.PI * 2);
  const angleStep = rng.pick([Math.PI / 2, Math.PI / 3, Math.PI / 4, Math.PI / 6]);
  const symmetry = rng.pick([5, 6, 8, 9, 12]);
  const radialCount = rng.pick([symmetry, symmetry * 2, symmetry * 3]);
  const layerMix = rng.chance(0.7);
  const paletteSize = palette.colors.length;

  for (let ring = 0; ring < ringCount; ring++) {
    const ringRadius = 0.16 + (ring / ringCount) * 0.34;
    const count = Math.max(3, Math.round(radialCount * rng.range(0.5, 1.2)));
    const kind = layerMix
      ? (rng.pick(['circle', 'arc', 'line', 'ring', 'triangle', 'poly']) as ShapeKind)
      : (rng.pick(['arc', 'ring', 'poly']) as ShapeKind);
    const spin = baseAngle + ring * (angleStep / ringCount) + rng.range(0, Math.PI);
    const shapeSize = rng.range(0.03, 0.075);
    const width = rng.range(1, 3.5);
    const fillOdds = rng.chance(0.35);

    for (let i = 0; i < count; i++) {
      const a = spin + (i / count) * Math.PI * 2;
      const colorIdx = (i + ring) % paletteSize;
      shapes.push({
        kind,
        x: 0.5 + Math.cos(a) * ringRadius,
        y: 0.5 + Math.sin(a) * ringRadius,
        r: shapeSize,
        a: a + spin,
        a2: angleStep,
        sides: symmetry,
        stroke: palette.colors[colorIdx],
        fill: fillOdds && rng.chance(0.6) ? palette.colors[(colorIdx + 2) % paletteSize] : null,
        width,
        alpha: rng.range(0.65, 1),
      });
    }
  }

  const petals = rng.int(60, 140);
  const petalColors = palette.colors;
  for (let i = 0; i < petals; i++) {
    const a = rng.range(0, Math.PI * 2);
    const dist = rng.range(0, 0.52) ** 1.4;
    shapes.push({
      kind: 'line',
      x: 0.5 + Math.cos(a) * dist,
      y: 0.5 + Math.sin(a) * dist,
      r: rng.range(0.002, 0.008),
      a: a + Math.PI / 2,
      a2: 0,
      sides: 0,
      stroke: petalColors[i % petalColors.length],
      fill: null,
      width: rng.range(0.5, 1.6),
      alpha: rng.range(0.2, 0.6),
    });
  }

  return { palette, shapes, aspect: 1 };
}

export function drawArtwork(
  ctx: CanvasRenderingContext2D,
  geo: ArtworkGeometry,
  size: number,
) {
  const { palette, shapes } = geo;
  ctx.save();
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, size, size);

  for (const s of shapes) {
    ctx.save();
    ctx.globalAlpha = s.alpha;
    ctx.translate(s.x * size, s.y * size);
    ctx.rotate(s.a);
    ctx.strokeStyle = s.stroke;
    ctx.lineWidth = Math.max(0.4, (s.width * size) / 900);
    const r = s.r * size;

    switch (s.kind) {
      case 'circle':
        if (s.fill) {
          ctx.fillStyle = s.fill;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      case 'ring':
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'arc':
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, s.a2);
        ctx.stroke();
        break;
      case 'line':
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.stroke();
        break;
      case 'triangle':
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.866, r * 0.5);
        ctx.lineTo(-r * 0.866, r * 0.5);
        ctx.closePath();
        if (s.fill) {
          ctx.fillStyle = s.fill;
          ctx.fill();
        }
        ctx.stroke();
        break;
      case 'poly': {
        ctx.beginPath();
        for (let i = 0; i <= s.sides; i++) {
          const pa = (i / s.sides) * Math.PI * 2;
          const px = Math.cos(pa) * r;
          const py = Math.sin(pa) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        if (s.fill) {
          ctx.fillStyle = s.fill;
          ctx.fill();
        }
        ctx.stroke();
        break;
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

export function seedToDate(seed: number): Date {
  return new Date(seed * 60000);
}

export function dateToSeed(d: Date): number {
  return Math.floor(d.getTime() / 60000);
}
