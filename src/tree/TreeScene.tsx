import { useMemo } from 'react';
import Blossom, { type BlossomSpec } from './Blossom';
import Lantern from './Lantern';
import { bez, bezTan, cubicPath, mulberry32, p, taperedOutline, type Cubic } from './geometry';
import { LANTERNS, type LanternId } from './sections';

/* ---------- the branch skeleton (viewBox 0 0 820 760) ---------- */

const A: Cubic = [p(-40, 262), p(190, 214), p(430, 300), p(720, 262)]; // main limb
const a = (t: number) => bez(A, t);
const B: Cubic = [a(0.22), p(250, 150), p(390, 92), p(600, 58)]; // up-right
const C: Cubic = [a(0.3), p(300, 330), p(360, 372), p(470, 388)]; // down-right
const D: Cubic = [a(0.62), p(520, 230), p(560, 190), p(650, 172)];
const E: Cubic = [bez(B, 0.45), p(360, 70), p(372, 30), p(400, -10)];
const F: Cubic = [p(-40, 70), p(120, 62), p(240, 22), p(330, -24)]; // top edge
const G: Cubic = [a(0.82), p(650, 300), p(705, 330), p(790, 338)];
const H: Cubic = [bez(F, 0.55), p(240, 80), p(290, 100), p(360, 104)];

interface Branch {
  c: Cubic;
  w0: number;
  w1: number;
}

const BRANCHES: Branch[] = [
  { c: F, w0: 30, w1: 4 },
  { c: H, w0: 9, w1: 2 },
  { c: B, w0: 22, w1: 3 },
  { c: E, w0: 8, w1: 1.5 },
  { c: C, w0: 18, w1: 3 },
  { c: D, w0: 11, w1: 2 },
  { c: G, w0: 7, w1: 1.5 },
  { c: A, w0: 58, w1: 5 },
];

/** Little twigs sprouting off the branches; each ends in a bud or a blossom. */
function makeTwigs(rng: () => number) {
  const twigs: Cubic[] = [];
  const hosts: [Cubic, number, number][] = [
    [A, 0.45, -1],
    [A, 0.72, 1],
    [A, 0.95, -1],
    [B, 0.7, -1],
    [B, 0.9, 1],
    [C, 0.75, 1],
    [C, 0.95, -1],
    [D, 0.85, -1],
    [F, 0.8, 1],
    [G, 0.7, 1],
    [H, 0.85, -1],
  ];
  for (const [c, t, side] of hosts) {
    const s = bez(c, t);
    const tan = bezTan(c, t);
    const n = { x: -tan.y * side, y: tan.x * side };
    const len = 28 + rng() * 26;
    const e = { x: s.x + (tan.x * 0.6 + n.x) * len, y: s.y + (tan.y * 0.6 + n.y) * len };
    twigs.push([s, p(s.x + tan.x * 10, s.y + tan.y * 10), p((s.x + e.x) / 2 + n.x * 6, (s.y + e.y) / 2 + n.y * 6), e]);
  }
  return twigs;
}

function makeBlossoms(rng: () => number, twigs: Cubic[]): BlossomSpec[] {
  const out: BlossomSpec[] = [];
  const pickTone = (): BlossomSpec['tone'] => {
    const v = rng();
    return v < 0.45 ? 'pink' : v < 0.75 ? 'white' : 'blush';
  };
  const add = (x: number, y: number, r: number, kind: BlossomSpec['kind'] = 'bloom') =>
    out.push({ x, y, r, rot: rng() * 360, tone: pickTone(), kind, jitter: [rng(), rng(), rng(), rng(), rng()] });

  const perBranch: [Branch, number][] = BRANCHES.map((b) => [b, Math.round(2 + (b.w0 / 58) * 4)]);
  for (const [b, count] of perBranch) {
    for (let i = 0; i < count; i++) {
      const t = 0.25 + rng() * 0.75;
      const pt = bez(b.c, t);
      const tan = bezTan(b.c, t);
      const side = rng() < 0.5 ? -1 : 1;
      const w = (b.w0 + (b.w1 - b.w0) * t) / 2;
      const off = (w + 4 + rng() * 8) * side;
      if (pt.x < 0 || pt.y < 0) continue;
      add(pt.x - tan.y * off, pt.y + tan.x * off, 13 + rng() * 11);
      if (rng() < 0.45) add(pt.x - tan.y * off * 1.6 + 10, pt.y + tan.x * off * 1.6 - 6, 4 + rng() * 3, 'bud');
    }
  }
  twigs.forEach((tw, i) => {
    const e = tw[3];
    if (i % 3 === 0) add(e.x, e.y, 5 + rng() * 2, 'bud');
    else add(e.x, e.y, 11 + rng() * 8);
  });
  return out;
}

/** Faint pencil "bark" strokes running along a branch. */
function barkStrokes(b: Branch, rng: () => number) {
  const marks: string[] = [];
  const n = Math.round(b.w0 / 7);
  for (let i = 0; i < n; i++) {
    const t0 = rng() * 0.7;
    const t1 = Math.min(1, t0 + 0.06 + rng() * 0.14);
    const s = bez(b.c, t0);
    const e = bez(b.c, t1);
    const tan = bezTan(b.c, t0);
    const w = ((b.w0 + (b.w1 - b.w0) * t0) / 2) * (rng() * 1.2 - 0.6);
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
  const art = useMemo(() => {
    const rng = mulberry32(20261123);
    const outlines = BRANCHES.map((b) => taperedOutline(b.c, b.w0, b.w1, rng));
    const bark = BRANCHES.flatMap((b) => barkStrokes(b, rng));
    const twigs = makeTwigs(rng);
    const blossoms = makeBlossoms(rng, twigs);
    return { outlines, bark, twigs, blossoms };
  }, []);

  const anchors = useMemo(
    () =>
      LANTERNS.map((l) => {
        const host = { A, C, B, D }[l.branch];
        return { ...l, pos: bez(host, l.t) };
      }),
    [],
  );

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

      {/* branches: each fill is followed by its own pencil outline, so the thick limb
          (drawn last) covers the bases of the branches that grow out of it */}
      {BRANCHES.map((_, i) => (
        <g key={i}>
          <path d={art.outlines[i]} fill="url(#barkFill)" filter="url(#barkTex)" />
          <g fill="none" stroke="#33241b" strokeLinecap="round" filter="url(#rough)">
            <path d={art.outlines[i]} strokeWidth={1.1} strokeOpacity={0.75} />
            <path d={art.outlines[i]} strokeWidth={0.6} strokeOpacity={0.3} transform="translate(1.6 1.2)" />
          </g>
        </g>
      ))}
      <g fill="none" strokeLinecap="round" filter="url(#rough)">
        {art.twigs.map((tw, i) => (
          <path key={`tw${i}`} d={cubicPath(tw)} stroke="#5c3b24" strokeWidth={2.2} />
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
          onOpen={(id, origin) => onOpen(id as LanternId, origin)}
        />
      ))}
    </svg>
  );
}
