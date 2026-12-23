export type Pt = { x: number; y: number };

export const p = (x: number, y: number): Pt => ({ x, y });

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

export interface Path {
  pts: Pt[];
  cum: number[]; // cumulative arc length at each point
  len: number;
}

function finish(pts: Pt[]): Path {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { pts, cum, len: cum[cum.length - 1] || 1 };
}

/** A smooth path through the points (Catmull-Rom). */
export function pathThrough(through: Pt[]): Path {
  const pts: Pt[] = [];
  for (let i = 0; i < through.length - 1; i++) {
    const [a, b, c, d] = [through[Math.max(0, i - 1)], through[i], through[i + 1], through[Math.min(through.length - 1, i + 2)]];
    const n = Math.max(1, Math.round(Math.hypot(c.x - b.x, c.y - b.y) / 4));
    for (let k = 0; k < n; k++) {
      const u = k / n;
      const at = (p0: number, p1: number, p2: number, p3: number) => 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3);
      pts.push({ x: at(a.x, b.x, c.x, d.x), y: at(a.y, b.y, c.y, d.y) });
    }
  }
  pts.push(through[through.length - 1]);
  return finish(pts);
}

function locate(path: Path, t: number) {
  const d = Math.min(1, Math.max(0, t)) * path.len;
  let lo = 0;
  let hi = path.cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (path.cum[mid] <= d) lo = mid;
    else hi = mid;
  }
  const span = path.cum[hi] - path.cum[lo] || 1;
  return { i: lo, j: hi, f: (d - path.cum[lo]) / span };
}

/** Point at arc-length fraction t ∈ [0, 1]. */
export function pathAt(path: Path, t: number): Pt {
  const { i, j, f } = locate(path, t);
  const a = path.pts[i];
  const b = path.pts[j];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/** Unit tangent at arc-length fraction t, averaged over a short stretch so it isn't jittery. */
export function pathTan(path: Path, t: number): Pt {
  const h = Math.min(0.04, 12 / path.len);
  const a = pathAt(path, Math.max(0, t - h));
  const b = pathAt(path, Math.min(1, t + h));
  const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
}

/** Filled outline of a path whose full width at t is width(t), with a slight wobble. */
export function taperedPathOutline(path: Path, width: (t: number) => number, rng: () => number): string {
  const steps = Math.max(10, Math.round(path.len / 7));
  const left: Pt[] = [];
  const right: Pt[] = [];
  let swell = 0; // drifts instead of jumping, so the edge undulates rather than jitters
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    swell = swell * 0.8 + (rng() - 0.5) * 0.045;
    const q = pathAt(path, t);
    const tan = pathTan(path, t);
    const w = (width(t) / 2) * (1 + swell);
    left.push({ x: q.x - tan.y * w, y: q.y + tan.x * w });
    right.push({ x: q.x + tan.y * w, y: q.y - tan.x * w });
  }
  return smoothClosed([...left, ...right.reverse()]);
}
