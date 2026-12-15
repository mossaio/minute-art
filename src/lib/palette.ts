export interface Palette {
  name: string;
  bg: string;
  colors: string[];
}

export const PALETTES: Palette[] = [
  {
    name: 'Dusk',
    bg: '#141a24',
    colors: ['#e8c39e', '#d97d54', '#8a4f2d', '#f4e9d8', '#b8552f'],
  },
  {
    name: 'Meadow',
    bg: '#101a12',
    colors: ['#a3c9a8', '#5b8c5a', '#e4d4b2', '#c8a94b', '#2d5a3d'],
  },
  {
    name: 'Tide',
    bg: '#0e1822',
    colors: ['#7ec8e3', '#3b7ea1', '#e0fbfc', '#1f5f7a', '#9ad1d4'],
  },
  {
    name: 'Ember',
    bg: '#1c1210',
    colors: ['#f2846b', '#c94f3d', '#f5d5b8', '#8c2f24', '#e8a87c'],
  },
  {
    name: 'Lilac',
    bg: '#171320',
    colors: ['#c8a8e9', '#9b7ede', '#f0e6fa', '#6a4c93', '#e3c8f9'],
  },
  {
    name: 'Slate',
    bg: '#15181c',
    colors: ['#d8dee6', '#9aa5b1', '#64748b', '#f1f5f9', '#475569'],
  },
  {
    name: 'Bloom',
    bg: '#1a1418',
    colors: ['#e8a1b6', '#d4587a', '#f7e3ea', '#a13d5d', '#f0c4d6'],
  },
  {
    name: 'Clay',
    bg: '#1a1613',
    colors: ['#d9b08c', '#b8763e', '#efe6d5', '#8c5a2b', '#c9a227'],
  },
];

export function getPalette(seed: number): Palette {
  return PALETTES[Math.abs(hashInt(seed)) % PALETTES.length];
}

function hashInt(n: number): number {
  let h = n | 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return h | 0;
}
