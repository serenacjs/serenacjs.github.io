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

/* ---------- branches with "elbows" ----------
   A real branch grows in short yearly segments and changes direction slightly at each node,
   so instead of one perfect curve we walk a guide curve, nudge each node sideways, and draw a
   fairly tight spline through the nodes. */

export interface Path {
  pts: Pt[];
  cum: number[]; // cumulative arc length at each point
  len: number;
  nodes: number[]; // arc-length positions (0..1) of the growth nodes, where side shoots and flowers start
}

function finish(pts: Pt[], nodePts: Pt[]): Path {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const len = cum[cum.length - 1] || 1;
  // each node is an exact sample point, so look it up
  const nodes = nodePts.map((n) => {
    let best = 0;
    let bd = Infinity;
    pts.forEach((q, i) => {
      const d = (q.x - n.x) ** 2 + (q.y - n.y) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return cum[best] / len;
  });
  return { pts, cum, len, nodes };
}

/**
 * Follow `guide`, splitting it into segments of about `seg` units; each inner node is pushed
 * sideways by up to `kink` × segment length, mostly alternating sides, which gives the zig-zag
 * elbows of a cherry or plum branch. Ends stay exactly where the guide puts them.
 */
export function elbowPath(guide: Cubic, rng: () => number, seg: number, kink: number): Path {
  const approxLen = Math.hypot(guide[1].x - guide[0].x, guide[1].y - guide[0].y) +
    Math.hypot(guide[2].x - guide[1].x, guide[2].y - guide[1].y) +
    Math.hypot(guide[3].x - guide[2].x, guide[3].y - guide[2].y);
  const n = Math.max(2, Math.round(approxLen / seg));
  const nodes: Pt[] = [];
  let sign = rng() < 0.5 ? -1 : 1;
  for (let i = 0; i <= n; i++) {
    const t = (i + (i > 0 && i < n ? (rng() - 0.5) * 0.4 : 0)) / n; // uneven segment lengths
    const q = bez(guide, t);
    if (i > 0 && i < n) {
      const tan = bezTan(guide, t);
      if (rng() < 0.75) sign = -sign; // usually alternate, sometimes bend the same way twice
      const off = sign * kink * (approxLen / n) * (0.35 + rng() * 0.65);
      nodes.push({ x: q.x - tan.y * off, y: q.y + tan.x * off });
    } else nodes.push(q);
  }
  // Hermite spline through the nodes with short tangents, so the turns stay a little angular
  const pts: Pt[] = [];
  const T = 0.32;
  for (let i = 0; i < nodes.length - 1; i++) {
    const p0 = nodes[Math.max(0, i - 1)];
    const p1 = nodes[i];
    const p2 = nodes[i + 1];
    const p3 = nodes[Math.min(nodes.length - 1, i + 2)];
    const m1 = i === 0 ? { x: (p2.x - p1.x) * 0.5, y: (p2.y - p1.y) * 0.5 } : { x: (p2.x - p0.x) * T, y: (p2.y - p0.y) * T };
    const m2 = i === nodes.length - 2 ? { x: (p2.x - p1.x) * 0.5, y: (p2.y - p1.y) * 0.5 } : { x: (p3.x - p1.x) * T, y: (p3.y - p1.y) * T };
    const steps = Math.max(4, Math.round(Math.hypot(p2.x - p1.x, p2.y - p1.y) / 4));
    for (let s = 0; s < steps; s++) {
      const u = s / steps;
      const h1 = 2 * u ** 3 - 3 * u ** 2 + 1;
      const h2 = u ** 3 - 2 * u ** 2 + u;
      const h3 = -2 * u ** 3 + 3 * u ** 2;
      const h4 = u ** 3 - u ** 2;
      pts.push({ x: h1 * p1.x + h2 * m1.x + h3 * p2.x + h4 * m2.x, y: h1 * p1.y + h2 * m1.y + h3 * p2.y + h4 * m2.y });
    }
  }
  pts.push(nodes[nodes.length - 1]);
  return finish(pts, nodes.slice(1, -1));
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
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const q = pathAt(path, t);
    const tan = pathTan(path, t);
    const w = (width(t) / 2) * (1 + (rng() - 0.5) * 0.12);
    left.push({ x: q.x - tan.y * w, y: q.y + tan.x * w });
    right.push({ x: q.x + tan.y * w, y: q.y - tan.x * w });
  }
  return smoothClosed([...left, ...right.reverse()]);
}
