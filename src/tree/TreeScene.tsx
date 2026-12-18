import { useMemo } from 'react';
import Blossom, { type BlossomSpec } from './Blossom';
import Lantern from './Lantern';
import { elbowPath, mulberry32, p, pathAt, pathTan, taperedPathOutline, type Cubic, type Path, type Pt } from './geometry';
import { LANTERNS, type LanternId } from './sections';

/* ---------- the branch (viewBox 0 0 820 760) ----------

   Built the way a cherry branch actually grows, and the way ink painters lay one in:
   - Everything comes off ONE limb entering from the left, fanning out at different angles
     (no separate parallel bars).
   - Branches grow in short segments and turn slightly at each node, so they have elbows
     instead of perfectly smooth arcs.
   - Leonardo's rule: where a branch splits off, the parent gets thinner so that
     parent² ≈ continuation² + side branch². Widths step down at forks, not just linearly.
   - Side branches leave at an acute angle in the direction of growth, alternate sides,
     and get shorter toward the tip; the leader stays dominant at every tip.
   - Cherry flowers come in clusters of 2–5 from one point (on short spurs or straight off
     older wood), with open space left between the clusters.
*/

interface Spec {
  id: string;
  from?: Pt; // the entering limb only
  parent?: string;
  at?: number; // where along the parent it starts (0..1 of the parent's length)
  guide: [Pt, Pt, Pt]; // guide curve after the start: two control points and the end
  w0: number;
  w1: number; // tip width before the fork step-downs are applied
  kink: number; // elbow strength
  seg: number; // growth-segment length
  tip?: { len: number; levels: number; side: number }; // how the tip splits into fine shoots
  spurs: number; // chance of a flowering spur at each node
  addOn?: boolean; // added later: grown from its own random stream, so the rest of the tree stays exactly as it was
}

/* The two main branches (A, the thick limb, and B, the long upper branch) rise toward the top
   middle; B reaches further, over the intro. Lower branches angle toward the intro text. */
const SPECS: Spec[] = [
  { id: 'A', from: p(-40, 300), guide: [p(240, 294), p(470, 278), p(630, 200)], w0: 58, w1: 15, kink: 0.08, seg: 75, tip: { len: 58, levels: 2, side: 1 }, spurs: 0.45 },
  // a smaller branch rising off the limb near the left edge, filling the top-left corner
  { id: 'J', parent: 'A', at: 0.07, guide: [p(20, 210), p(46, 118), p(150, 52)], w0: 13, w1: 3, kink: 0.15, seg: 46, tip: { len: 40, levels: 1, side: -1 }, spurs: 0.55, addOn: true },
  { id: 'B', parent: 'A', at: 0.17, guide: [p(250, 170), p(560, 86), p(880, 22)], w0: 28, w1: 5, kink: 0.12, seg: 62, tip: { len: 56, levels: 2, side: 1 }, spurs: 0.55 },
  { id: 'C', parent: 'A', at: 0.3, guide: [p(300, 326), p(370, 374), p(460, 398)], w0: 18, w1: 3.5, kink: 0.13, seg: 50, tip: { len: 48, levels: 2, side: 1 }, spurs: 0.6 },
  { id: 'F', parent: 'B', at: 0.2, guide: [p(240, 120), p(320, 44), p(530, 24)], w0: 13, w1: 3, kink: 0.15, seg: 48, tip: { len: 44, levels: 1, side: 1 }, spurs: 0.6 },
  { id: 'H', parent: 'F', at: 0.55, guide: [p(380, 64), p(420, 78), p(458, 78)], w0: 5, w1: 1.6, kink: 0.12, seg: 30, tip: { len: 24, levels: 1, side: 1 }, spurs: 0.4 },
  { id: 'D', parent: 'A', at: 0.55, guide: [p(440, 290), p(510, 312), p(590, 322)], w0: 11, w1: 2.4, kink: 0.15, seg: 44, tip: { len: 36, levels: 1, side: 1 }, spurs: 0.6 },
  { id: 'I', parent: 'A', at: 0.71, guide: [p(482, 226), p(496, 200), p(520, 182)], w0: 6, w1: 1.6, kink: 0.1, seg: 30, tip: { len: 20, levels: 1, side: -1 }, spurs: 0 },
  { id: 'E', parent: 'B', at: 0.6, guide: [p(570, 112), p(620, 120), p(676, 128)], w0: 7, w1: 1.8, kink: 0.15, seg: 40, tip: { len: 28, levels: 1, side: 1 }, spurs: 0.5 },
  { id: 'G', parent: 'A', at: 0.85, guide: [p(600, 252), p(640, 282), p(688, 300)], w0: 7, w1: 1.8, kink: 0.15, seg: 40, tip: { len: 28, levels: 1, side: 1 }, spurs: 0.5 },
];

interface Limb {
  id: string;
  path: Path;
  depth: number; // 0 = entering limb, 1 = off it, … ; fine shoots are 10+
  width: (t: number) => number;
  kind: 'limb' | 'shoot' | 'spur';
}

const seedOf = (s: string) => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261);
const smooth = (e0: number, e1: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return u * u * (3 - 2 * u);
};

/** Width profile: a gentle taper, stepped down after every branch that leaves (Leonardo's rule). */
function widthFn(w0: number, w1: number, kids: { t: number; w: number }[]) {
  const base = (t: number) => w0 + (w1 - w0) * t;
  const steps = [...kids].sort((x, y) => x.t - y.t);
  return (t: number) => {
    let w = base(t);
    let k = 1;
    for (const c of steps) {
      if (t <= c.t - 0.01) break;
      const here = base(c.t) * k;
      const after = Math.sqrt(Math.max(0.45, 1 - (c.w / here) ** 2)); // never thinner than ~2/3 in one step
      k *= 1 - (1 - after) * smooth(c.t - 0.01, c.t + 0.06, t);
    }
    return w * k;
  };
}

function buildSkeleton() {
  const byId = new Map<string, { spec: Spec; path: Path; depth: number }>();
  for (const s of SPECS) {
    const parent = s.parent ? byId.get(s.parent)! : undefined;
    const start = parent ? pathAt(parent.path, s.at!) : s.from!;
    const guide: Cubic = [start, ...s.guide];
    byId.set(s.id, { spec: s, path: elbowPath(guide, mulberry32(seedOf(s.id)), s.seg, s.kink), depth: parent ? parent.depth + 1 : 0 });
  }
  const limbs = new Map<string, Limb>();
  for (const [id, { spec, path, depth }] of byId) {
    const kids = SPECS.filter((c) => c.parent === id).map((c) => ({ t: c.at!, w: c.w0 }));
    limbs.set(id, { id, path, depth, width: widthFn(spec.w0, spec.w1, kids), kind: 'limb' });
  }
  return limbs;
}

const SKELETON = buildSkeleton();
const limb = (id: string) => SKELETON.get(id)!;

/** A short tapering shoot from `s` heading along angle `ang`, curving gently. */
function shoot(s: Pt, startTan: Pt, ang: number, len: number, rng: () => number): Path {
  const dir = { x: Math.cos(ang), y: Math.sin(ang) };
  const bend = (rng() - 0.5) * len * 0.3;
  const e = p(s.x + dir.x * len, s.y + dir.y * len);
  const guide: Cubic = [
    s,
    p(s.x + startTan.x * len * 0.3, s.y + startTan.y * len * 0.3), // leaves along the parent's line, so the joint flows
    p(s.x + dir.x * len * 0.7 - dir.y * bend, s.y + dir.y * len * 0.7 + dir.x * bend),
    e,
  ];
  return elbowPath(guide, rng, Math.max(14, len / 2), 0.1);
}

/** Nearest distance from q to any limb other than `skip`, minus that limb's half width. */
function clearance(q: Pt, limbs: Limb[], skip: Limb) {
  let best = Infinity;
  for (const l of limbs) {
    if (l === skip) continue;
    const n = Math.max(8, Math.round(l.path.len / 10));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = pathAt(l.path, t);
      best = Math.min(best, Math.hypot(a.x - q.x, a.y - q.y) - l.width(t) / 2);
    }
  }
  return best;
}

interface Growth {
  limbs: Limb[];
  clusters: { at: Pt; out: Pt; size: 'spur' | 'tip' | 'bark' }[];
}

/**
 * Fine shoots at every tip (the leader carries on, usually one shorter side shoot splits off,
 * and only the leader splits again), plus short flowering spurs at the growth nodes.
 */
function grow(strings: { x: number; y: number }[], specs: Spec[], rng: () => number, others: Limb[] = []): Growth {
  const own = specs.map((s) => limb(s.id));
  const all: Limb[] = [...others, ...own];
  const clusters: Growth['clusters'] = [];
  const nearString = (q: Pt) => strings.some((s) => q.y > s.y - 4 && Math.abs(q.x - s.x) < 16);

  const tipOf = (parent: Limb, len: number, levels: number, side: number, depth: number) => {
    const s = pathAt(parent.path, 1);
    const tan = pathTan(parent.path, 1);
    const base = Math.atan2(tan.y, tan.x);
    const w = parent.width(1);
    const sideSign = rng() < 0.8 ? side : -side;
    const shoots = [{ da: (rng() - 0.5) * 0.3 - 0.06, l: len * (0.85 + rng() * 0.25), w, leader: true }];
    if (rng() < 0.85) shoots.push({ da: sideSign * (0.5 + rng() * 0.4), l: len * (0.4 + rng() * 0.25), w: w * 0.62, leader: false });
    for (const sh of shoots) {
      const path = shoot(s, tan, base + sh.da, sh.l, rng);
      const last = depth >= levels || !sh.leader;
      const tipW = last ? 0.5 : Math.max(0.9, sh.w * 0.55);
      const child: Limb = { id: `${parent.id}>`, path, depth: 10 + depth, width: (t) => sh.w + (tipW - sh.w) * t ** 0.85, kind: 'shoot' };
      all.push(child);
      if (!last) tipOf(child, len * 0.6, levels, side, depth + 1);
      else {
        const e = pathAt(path, 1);
        if (e.x > 0 && e.y > 0) clusters.push({ at: e, out: pathTan(path, 1), size: 'tip' });
      }
    }
  };
  for (const s of specs) if (s.tip) tipOf(limb(s.id), s.tip.len, s.tip.levels, s.tip.side, 1);

  // spurs and flowers on the wood itself, at the growth nodes
  for (const s of specs) {
    const l = limb(s.id);
    let sign = rng() < 0.5 ? -1 : 1;
    for (const t of l.path.nodes) {
      sign = -sign;
      if (t < 0.12) continue;
      const q = pathAt(l.path, t);
      const tan = pathTan(l.path, t);
      const half = l.width(t) / 2;
      if (rng() < s.spurs) {
        // leave at 35–60° on alternating sides; flowering shoots favour growing upward
        let side = sign;
        const normalY = tan.x * side; // y of the side normal
        if (normalY > 0.3 && rng() < 0.6) side = -side;
        const ang = Math.atan2(tan.y, tan.x) + side * (0.6 + rng() * 0.45);
        const len = (16 + rng() * 20) * (1 - 0.35 * t);
        const startPt = { x: q.x + -tan.y * side * half * 0.6, y: q.y + tan.x * side * half * 0.6 };
        const path = shoot(startPt, tan, ang, len, rng);
        const e = pathAt(path, 1);
        if (e.x < 0 || e.y < 4 || nearString(e) || clearance(e, all, l) < 10) continue;
        all.push({ id: `${s.id}~`, path, depth: 20, width: (u) => 2.8 + (0.6 - 2.8) * u, kind: 'spur' });
        clusters.push({ at: e, out: pathTan(path, 1), size: 'spur' });
      } else if (rng() < 0.35) {
        // flowers straight off older wood, on the upper side
        const up = tan.x >= 0 ? { x: tan.y, y: -tan.x } : { x: -tan.y, y: tan.x };
        const at = { x: q.x + up.x * (half + 2), y: q.y + up.y * (half + 2) };
        if (at.y > 4 && !nearString(at) && clearance(at, all, l) > 12) clusters.push({ at, out: up, size: 'bark' });
      }
    }
  }
  return { limbs: all.slice(others.length), clusters };
}

/** Clusters of 1–4 blossoms (with the odd bud) radiating from one point. */
function makeBlossoms(clusters: Growth['clusters'], rng: () => number): BlossomSpec[] {
  const out: BlossomSpec[] = [];
  const pickTone = (): BlossomSpec['tone'] => {
    const v = rng();
    return v < 0.45 ? 'pink' : v < 0.75 ? 'white' : 'blush';
  };
  const add = (x: number, y: number, r: number, kind: BlossomSpec['kind'] = 'bloom') =>
    out.push({ x, y, r, rot: rng() * 360, tone: pickTone(), kind, jitter: [rng(), rng(), rng(), rng(), rng()] });

  for (const c of clusters) {
    const v = rng();
    const count =
      c.size === 'tip' ? (v < 0.45 ? 1 : 0) : c.size === 'spur' ? (v < 0.35 ? 3 : v < 0.85 ? 2 : 1) : v < 0.5 ? 2 : 1;
    const base = Math.atan2(c.out.y, c.out.x);
    for (let i = 0; i < count; i++) {
      const a = base + (rng() - 0.5) * 2.2;
      const d = i === 0 ? 4 + rng() * 4 : 12 + rng() * 8;
      add(c.at.x + Math.cos(a) * d, c.at.y + Math.sin(a) * d, (i === 0 ? 15 : 12) + rng() * 7);
    }
    if (count === 0 || rng() < 0.3) {
      const a = base + (rng() - 0.5) * 1.6;
      const d = count === 0 ? 1 : 14 + rng() * 5;
      add(c.at.x + Math.cos(a) * d, c.at.y + Math.sin(a) * d, 3.5 + rng() * 2.5, 'bud');
    }
  }
  return out;
}

/** Faint pencil "bark" strokes running along a branch. */
function barkStrokes(l: Limb, rng: () => number) {
  const marks: string[] = [];
  const n = Math.round(l.width(0) / 7);
  for (let i = 0; i < n; i++) {
    const t0 = rng() * 0.7;
    const t1 = Math.min(1, t0 + (20 + rng() * 50) / l.path.len);
    const s = pathAt(l.path, t0);
    const e = pathAt(l.path, t1);
    const tan = pathTan(l.path, t0);
    const w = (l.width(t0) / 2) * (rng() * 1.2 - 0.6);
    marks.push(
      `M${(s.x - tan.y * w).toFixed(1)} ${(s.y + tan.x * w).toFixed(1)} L${(e.x - tan.y * w).toFixed(1)} ${(e.y + tan.x * w).toFixed(1)}`,
    );
  }
  return marks;
}

interface TreeSceneProps {
  onOpen: (id: LanternId, origin: { x: number; y: number }) => void;
}

export default function TreeScene({ onOpen }: TreeSceneProps) {
  const anchors = useMemo(
    () =>
      LANTERNS.map((l) => {
        const pos = pathAt(limb(l.branch).path, l.t);
        return { ...l, pos, length: Math.max(40, l.hangTo - pos.y) };
      }),
    [],
  );

  const art = useMemo(() => {
    const strings = anchors.map((a) => a.pos);
    // the original tree, then add-on branches from their own random streams, so adding one
    // doesn't reshuffle the flowers and twigs everywhere else
    const base = grow(strings, SPECS.filter((s) => !s.addOn), mulberry32(7741));
    const extra = grow(strings, SPECS.filter((s) => s.addOn), mulberry32(9157), base.limbs);
    const draw = (limbs: Limb[], clusters: Growth['clusters'], rng: () => number) => {
      const order = [...limbs].sort((x, y) => y.depth - x.depth);
      return {
        branches: order.filter((l) => l.kind !== 'spur').map((l) => ({ depth: l.depth, d: taperedPathOutline(l.path, l.width, rng) })),
        spurs: order.filter((l) => l.kind === 'spur').map((l) => taperedPathOutline(l.path, l.width, rng)),
        bark: order.filter((l) => l.kind === 'limb').flatMap((l) => barkStrokes(l, rng)),
        blossoms: makeBlossoms(clusters, rng),
      };
    };
    const a = draw(base.limbs, base.clusters, mulberry32(20261123));
    const b = draw(extra.limbs, extra.clusters, mulberry32(424242));
    // finest first, so each thicker branch drawn after them covers their bases
    const branches = [...a.branches, ...b.branches].sort((x, y) => y.depth - x.depth).map((x) => x.d);
    return { branches, spurs: [...a.spurs, ...b.spurs], bark: [...a.bark, ...b.bark], blossoms: [...a.blossoms, ...b.blossoms] };
  }, [anchors]);

  return (
    <svg className="tree-svg" viewBox="0 0 820 760" preserveAspectRatio="xMinYMin meet" role="group" aria-label="Cherry blossom branch with lanterns">
      <defs>
        <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="2.6" />
        </filter>
        {/* grainy, pencil-and-wash texture for the bark */}
        <filter id="barkTex" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="8" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.7 0 0 0 0.55" result="grainA" />
          <feComposite in="SourceGraphic" in2="grainA" operator="in" result="grained" />
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="5" result="warp" />
          <feDisplacementMap in="grained" in2="warp" scale="4" />
        </filter>
        <filter id="petalTex" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="2" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.7 0 0 0 0.55" result="grainA" />
          <feComposite in="SourceGraphic" in2="grainA" operator="in" result="grained" />
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="6" result="warp" />
          <feDisplacementMap in="grained" in2="warp" scale="2.2" />
        </filter>
        <linearGradient id="barkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7b5236" />
          <stop offset="1" stopColor="#5c3b24" />
        </linearGradient>
        <radialGradient id="lanternBody" cx="0.42" cy="0.38" r="0.65">
          <stop offset="0" stopColor="#d4493b" />
          <stop offset="0.7" stopColor="#b5322a" />
          <stop offset="1" stopColor="#8a2219" />
        </radialGradient>
        {/* turning edges of the paper globe, and the shadow where it tucks under each cap */}
        <linearGradient id="lanternSides" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5e140f" stopOpacity="0.75" />
          <stop offset="0.2" stopColor="#7a1b14" stopOpacity="0.25" />
          <stop offset="0.45" stopColor="#7a1b14" stopOpacity="0" />
          <stop offset="0.72" stopColor="#7a1b14" stopOpacity="0.18" />
          <stop offset="1" stopColor="#4f100c" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id="lanternEnds" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f100c" stopOpacity="0.7" />
          <stop offset="0.14" stopColor="#7a1b14" stopOpacity="0" />
          <stop offset="0.8" stopColor="#7a1b14" stopOpacity="0" />
          <stop offset="1" stopColor="#4f100c" stopOpacity="0.75" />
        </linearGradient>
        {/* black lacquer, with a little sheen on the left */}
        <linearGradient id="lanternCap" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1d140f" />
          <stop offset="0.3" stopColor="#4a382c" />
          <stop offset="0.55" stopColor="#2a1d16" />
          <stop offset="1" stopColor="#140d0a" />
        </linearGradient>
        <radialGradient id="lanternLit" cx="0.5" cy="0.5" r="0.6">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#ffbe5c" stopOpacity="0.6" />
          <stop offset="1" stopColor="#e0552d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lanternGlow">
          <stop offset="0" stopColor="#ffd56b" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="#ffcf5a" stopOpacity="0.38" />
          <stop offset="1" stopColor="#ffd56b" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* branches, finest first: each fill is followed by its own pencil outline, so a thicker
          branch drawn later covers the bases of the ones that grow out of it */}
      {art.branches.map((d, i) => (
        <g key={i}>
          {/* opaque paper-coloured underlayer: where one branch lies over another, the top one
              fully hides the one below instead of the two grainy fills doubling up into a dark patch */}
          <path d={d} fill="var(--paper, #ece5d8)" />
          <path d={d} fill="url(#barkFill)" filter="url(#barkTex)" />
          <g fill="none" stroke="#33241b" strokeLinecap="round" filter="url(#rough)">
            <path d={d} strokeWidth={1.1} strokeOpacity={0.75} />
            <path d={d} strokeWidth={0.6} strokeOpacity={0.3} transform="translate(1.6 1.2)" />
          </g>
        </g>
      ))}
      <g fill="none" strokeLinecap="round" filter="url(#rough)">
        {art.spurs.map((d, i) => (
          <path key={`tw${i}`} d={d} fill="#5c3b24" stroke="none" />
        ))}
        {art.bark.map((d, i) => (
          <path key={`b${i}`} d={d} stroke="#33241b" strokeWidth={0.8} strokeOpacity={0.4} />
        ))}
      </g>

      {/* blossoms */}
      <g filter="url(#petalTex)">
        {art.blossoms.map((b, i) => (
          <Blossom key={i} {...b} />
        ))}
      </g>

      {/* lanterns */}
      {anchors.map((l) => (
        <Lantern
          key={l.id}
          id={l.id}
          label={l.label}
          x={l.pos.x}
          y={l.pos.y}
          length={l.length}
          size={l.size}
          delay={l.delay}
          decor={l.decor}
          glyph={l.glyph}
          onOpen={(id, origin) => onOpen(id as LanternId, origin)}
        />
      ))}
    </svg>
  );
}
