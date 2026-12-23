import { memo, useMemo } from 'react';
import { mulberry32 } from './geometry';

/* Tufts of grass at the foot of the tree, painted like the rest of it: light green washes with the bark's
   grain, and a brown ink outline with a second, slightly offset pencil line. The blades of a tuft
   grow from one root and fan out; each is narrow at the root, widest a third of the way up, and
   curves over to a fine point. */

const INK = '#33241b';
const TONES = ['#b3c283', '#c0c98c', '#a5b778', '#cbcf98', '#b8c688'];

interface Tuft {
  x: number;
  n: number; // blades
  h: number; // height of the tallest
  spread: number; // how far the outer blades lean, as a fraction of the height
}

/** How far below `ground` the tufts are rooted: along the bottom edge of the trunk, which rises a
 *  little toward the end of its root (see buildTrunk), then level with where the girl sits. */
const rootLine = (x: number) => (x > 60 && x < 110 ? 6.3 - (x - 60) * 0.06 : 6.3);

/** Behind the girl: tall against the trunk, shorter further out. */
const BACK: Tuft[] = [
  { x: 2, n: 8, h: 31, spread: 0.3 },
  { x: 12, n: 6, h: 22, spread: 0.34 },
  { x: 22, n: 6, h: 25, spread: 0.32 },
  { x: 32, n: 5, h: 18, spread: 0.36 },
  { x: 41, n: 8, h: 27, spread: 0.32 },
  { x: 53, n: 6, h: 19, spread: 0.36 },
  { x: 133, n: 5, h: 13, spread: 0.45 },
  { x: 145, n: 5, h: 16, spread: 0.42 },
  { x: 156, n: 7, h: 21, spread: 0.38 },
  { x: 168, n: 6, h: 16, spread: 0.42 },
  { x: 180, n: 4, h: 12, spread: 0.45 },
  { x: 241, n: 6, h: 17, spread: 0.42 },
  { x: 252, n: 7, h: 19, spread: 0.4 },
  { x: 265, n: 5, h: 12, spread: 0.48 },
];
/** In front of her: low, so they only tuck in her hem and shoes. */
const FRONT: Tuft[] = [
  { x: 8, n: 5, h: 15, spread: 0.42 },
  { x: 28, n: 6, h: 16, spread: 0.42 },
  { x: 47, n: 5, h: 14, spread: 0.45 },
  { x: 67, n: 6, h: 15, spread: 0.45 },
  { x: 82, n: 5, h: 12, spread: 0.5 },
  { x: 102, n: 5, h: 10, spread: 0.55 },
  { x: 121, n: 5, h: 11, spread: 0.5 },
  { x: 150, n: 4, h: 9, spread: 0.55 },
  { x: 174, n: 5, h: 10, spread: 0.52 },
  { x: 191, n: 5, h: 12, spread: 0.48 },
  { x: 220, n: 4, h: 7, spread: 0.6 },
  { x: 248, n: 5, h: 10, spread: 0.52 },
  { x: 270, n: 4, h: 8, spread: 0.58 },
];

interface Blade {
  d: string;
  vein: string; // a fold down the middle, on the bigger blades only
  tone: string;
}

const f = (v: number) => v.toFixed(1);

function blade(x: number, y: number, lean: number, len: number, w: number, tone: string): Blade {
  // centre line: up from the root, then bending over; the more it leans, the more the tip droops
  const c = { x: x + lean * 0.18, y: y - len * 0.72 };
  const tip = { x: x + lean, y: y - len + Math.abs(lean) * 0.28 };
  const left: string[] = [];
  const right: string[] = [];
  const mid: string[] = [];
  const N = 9;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const u = 1 - t;
    const px = u * u * x + 2 * u * t * c.x + t * t * tip.x;
    const py = u * u * y + 2 * u * t * c.y + t * t * tip.y;
    const dx = 2 * u * (c.x - x) + 2 * t * (tip.x - c.x);
    const dy = 2 * u * (c.y - y) + 2 * t * (tip.y - c.y);
    const l = Math.hypot(dx, dy) || 1;
    const half = w * (0.5 + 1.5 * t) * (1 - t) ** 0.9;
    left.push(`${f(px + (dy / l) * half)} ${f(py - (dx / l) * half)}`);
    right.unshift(`${f(px - (dy / l) * half)} ${f(py + (dx / l) * half)}`);
    if (i > 1 && i < 7) mid.push(`${f(px)} ${f(py)}`);
  }
  return { d: `M${left.join(' L')} L${right.join(' L')}Z`, vein: len > 14 ? `M${mid.join(' L')}` : '', tone };
}

function grow(tufts: Tuft[], ground: number, seed: number): Blade[] {
  const rng = mulberry32(seed);
  const all: Blade[] = [];
  for (const { x, n, h, spread } of tufts) {
    const blades = Array.from({ length: n }, (_, i) => {
      const side = n > 1 ? (i / (n - 1)) * 2 - 1 : 0; // -1 at the left of the tuft, 1 at the right
      const fan = side + (rng() - 0.5) * 0.45;
      const len = h * (1 - 0.42 * Math.abs(side)) * (0.78 + rng() * 0.34);
      return {
        len,
        art: blade(x + side * 3.6 + (rng() - 0.5) * 1.6, ground + rootLine(x) + (rng() - 0.5) * 0.5, fan * h * spread, len,
          0.75 + len * 0.02 + rng() * 0.25, TONES[Math.floor(rng() * TONES.length)]),
      };
    });
    // tallest at the back of each tuft
    all.push(...blades.sort((a, b) => b.len - a.len).map((b) => b.art));
  }
  return all;
}

/** One layer of tufts. It keeps still, so it belongs in an svg of its own, apart from the girl. */
function Grass({ ground, layer }: { ground: number; layer: 'back' | 'front' }) {
  const blades = useMemo(() => grow(layer === 'back' ? BACK : FRONT, ground, layer === 'back' ? 77 : 142), [ground, layer]);
  const shade = `grassShade-${layer}`;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        {/* darker where the blades crowd together at the root */}
        <linearGradient id={shade} gradientUnits="userSpaceOnUse" x1="0" y1={ground + 7} x2="0" y2={ground - 8}>
          <stop offset="0" stopColor="#4a4f28" stopOpacity="0.26" />
          <stop offset="1" stopColor="#4a4f28" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={INK} strokeWidth={0.5} strokeOpacity={0.18} transform="translate(0.7 0.5)">
        {blades.map((b, i) => <path key={i} d={b.d} />)}
      </g>
      {/* paper underneath, so nothing behind shows through the grain */}
      <g fill="var(--paper, #ece5d8)">{blades.map((b, i) => <path key={i} d={b.d} />)}</g>
      <g filter="url(#barkTex)">
        {blades.map((b, i) => (
          <g key={i}>
            <path d={b.d} fill={b.tone} />
            <path d={b.d} fill={`url(#${shade})`} stroke={INK} strokeWidth={0.5} strokeOpacity={0.6} />
            {b.vein && <path d={b.vein} fill="none" stroke={INK} strokeWidth={0.35} strokeOpacity={0.28} />}
          </g>
        ))}
      </g>
    </g>
  );
}

export default memo(Grass);
