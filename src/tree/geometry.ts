export type Pt = { x: number; y: number };
export type Cubic = [Pt, Pt, Pt, Pt];

export const p = (x: number, y: number): Pt => ({ x, y });

/** Point on a cubic Bézier curve at t ∈ [0, 1]. */
export function bez(c: Cubic, t: number): Pt {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const d = 3 * u * t * t;
  const e = t * t * t;
  return {
    x: a * c[0].x + b * c[1].x + d * c[2].x + e * c[3].x,
    y: a * c[0].y + b * c[1].y + d * c[2].y + e * c[3].y,
  };
}

/** Unit tangent of a cubic Bézier curve at t. */
export function bezTan(c: Cubic, t: number): Pt {
  const u = 1 - t;
  const x =
    3 * u * u * (c[1].x - c[0].x) + 6 * u * t * (c[2].x - c[1].x) + 3 * t * t * (c[3].x - c[2].x);
  const y =
    3 * u * u * (c[1].y - c[0].y) + 6 * u * t * (c[2].y - c[1].y) + 3 * t * t * (c[3].y - c[2].y);
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len };
}

/** Small deterministic PRNG so the "random" layout is the same on every visit. */
export function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => n.toFixed(1);

/** Smooth closed path through points (quadratic curves via midpoints). */
function smoothClosed(pts: Pt[]): string {
  const n = pts.length;
  const mid = (a: Pt, b: Pt) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const start = mid(pts[n - 1], pts[0]);
  let d = `M${f(start.x)} ${f(start.y)}`;
  for (let i = 0; i < n; i++) {
    const cur = pts[i];
    const m = mid(cur, pts[(i + 1) % n]);
    d += ` Q${f(cur.x)} ${f(cur.y)} ${f(m.x)} ${f(m.y)}`;
  }
  return d + 'Z';
}

/** Filled outline of a branch that tapers from w0 to w1 along the curve, with slight wobble. */
export function taperedOutline(c: Cubic, w0: number, w1: number, rng: () => number, steps = 26): string {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const pt = bez(c, t);
    const tan = bezTan(c, t);
    const nx = -tan.y;
    const ny = tan.x;
    const w = ((w0 + (w1 - w0) * Math.pow(t, 0.8)) / 2) * (1 + (rng() - 0.5) * 0.16);
    left.push({ x: pt.x + nx * w, y: pt.y + ny * w });
    right.push({ x: pt.x - nx * w, y: pt.y - ny * w });
  }
  return smoothClosed([...left, ...right.reverse()]);
}

/** Open path string for a cubic curve. */
export function cubicPath(c: Cubic): string {
  return `M${f(c[0].x)} ${f(c[0].y)} C${f(c[1].x)} ${f(c[1].y)} ${f(c[2].x)} ${f(c[2].y)} ${f(c[3].x)} ${f(c[3].y)}`;
}
