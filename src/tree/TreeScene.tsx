import { memo, useMemo } from 'react';
import Blossom, { petalPath, pose, sidePetals, type BlossomSpec } from './Blossom';
import { TREE, spread, type Limb } from './branches';
import Lantern from './Lantern';
import { mulberry32, p, pathAt, pathTan, type Pt } from './geometry';
import { LANTERNS, type LanternId } from './sections';
import { SHOW_TRUNK, TrunkBark, buildTrunk } from './Trunk';
import { SCENE_H, SCENE_W } from './useGround';

/* The branches grow in branches.ts; this draws them, and dresses them in blossom:
   - Buds sit on spurs: short woody pegs on the edge of a branch, leaning the way it grows. Lone buds
     only come on young wood, and no stalk doubles back over the bark.
   - Cherry flowers come in clusters from one bud, each on its own thin stalk that arches over with
     the flower's weight. A flower faces the way its stalk points, so the middle of a cluster looks
     at us and the outside is seen in profile.
   - Flowers open from the older wood outward: full clusters on the branches, half-open flowers and
     deep pink buds on the young twigs. Petals pale with age, so a cluster is mostly one colour.
   - Old wood flowers too: buds asleep under the bark of the big limbs break straight through it,
     in tight short-stalked tufts that face us (see limbTufts). They come in drifts, with late buds
     still in their scales. The lower trunk stays bare. */

interface Cluster {
  at: Pt; // on the edge of the wood
  out: Pt; // the way the spur points
  wood: number; // width of the branch there
  size: 'spur' | 'tip' | 'bark' | 'twig';
}

const BARE = 25; // wood thicker than this has no spurs, only tufts out of the bark
const BARE_BELOW = 312; // no tufts lower than this, under the big limb
const THIN_BELOW = 160; // on the trunk, every other tuft below this is left out
const TRUNK_BARE = 245; // and all of them below this
const YOUNG = 9; // and thicker than this, no lone buds

/** How far the real edge of the wood is from the middle of a branch. Joints swell, so it can be further than half the width. */
function edgeFrom(q: Pt, out: Pt, w: number) {
  if (w < 4) return w / 2; // twigs are drawn on their own, at their own width
  let d = 0;
  while (d < w && TREE.clear(p(q.x + out.x * d, q.y + out.y * d)) < 0) d += 0.5;
  return d;
}

/**
 * Flowers for every branch: full clusters where there is room, then young ones at the tips and in
 * between, then buds tight against the bark. Each keeps its distance from the ones
 * already there, so the wood still shows.
 */
function dress(limbs: Limb[], strings: Pt[], rng: () => number): Cluster[] {
  const found: Cluster[] = [];
  const free = (at: Pt, gap: number, side: number) =>
    at.x > -8 && at.y > -8 &&
    !strings.some((s) => at.y > s.y - 4 && Math.abs(at.x - s.x) < side) &&
    !found.some((o) => Math.hypot(o.at.x - at.x, o.at.y - at.y) < gap);
  const passes: { size: Cluster['size']; gap: number }[] = [{ size: 'spur', gap: 35 }, { size: 'tip', gap: 27 }, { size: 'twig', gap: 17 }];
  for (const { size, gap } of passes) {
    if (size === 'tip') {
      for (const l of limbs) {
        const at = pathAt(l.path, 1);
        if (free(at, 19, 14)) found.push({ at, out: pathTan(l.path, 1), wood: l.width(1), size: 'tip' });
      }
    }
    for (const l of limbs) {
      const steps = Math.floor(l.path.len / 6);
      for (let i = 1; i < steps; i++) {
        const t = (i + rng() * 0.8) / steps;
        const up = rng() < 0.7; // mostly on the side that gets the light
        const w = l.width(t);
        if (w > (size === 'twig' ? YOUNG : BARE) || (size === 'spur' && w < 2.2)) continue;
        const [q, tan] = [pathAt(l.path, t), pathTan(l.path, t)];
        const side = (tan.x >= 0 ? 1 : -1) * (up ? 1 : -1);
        const out = { x: tan.y * side, y: -tan.x * side };
        const edge = edgeFrom(q, out, w);
        if (edge > w / 2 + 2.5) continue; // in the crook of a joint
        const at = p(q.x + out.x * edge, q.y + out.y * edge);
        if (!free(at, gap, size === 'twig' ? 7 : 18)) continue;
        const lean = p((out.x + tan.x * 0.6) / 1.166, (out.y + tan.y * 0.6) / 1.166);
        if ([5, 10].some((d) => TREE.clear(p(at.x + lean.x * d, at.y + lean.y * d)) < 2)) continue; // room to grow, clear of other branches
        found.push({ at, out: lean, wood: w, size });
      }
    }
  }
  return found;
}

const TONES: BlossomSpec['tone'][] = ['pink', 'blush', 'white']; // youngest to oldest

/** A spur: a stub of wood, flared where it leaves the branch and blunt at the end. */
function spurPath(at: Pt, out: Pt, len: number, base: number, tip: number) {
  const q = (along: number, across: number) => `${(at.x + out.x * along - out.y * across).toFixed(2)} ${(at.y + out.y * along + out.x * across).toFixed(2)}`;
  return `M${q(-1.6, base)} Q${q(len * 0.25, tip)} ${q(len, tip)} Q${q(len + 0.7, 0)} ${q(len, -tip)} Q${q(len * 0.25, -tip)} ${q(-1.6, -base)}Z`;
}

/** Clusters of blossoms and buds, each on its own stalk, fanned out from one bud and nodding a little. */
function makeBlossoms(clusters: Cluster[], rng: () => number) {
  const blooms: BlossomSpec[] = [];
  const behind: BlossomSpec[] = []; // drawn before the wood
  const stalks: string[] = [];
  const spurs: string[] = []; // the stubs of wood the stalks come out of
  const f = (n: number) => n.toFixed(1);

  for (const c of clusters) {
    const v = rng();
    const young = c.size === 'tip' || c.size === 'twig';
    const kinds: BlossomSpec['kind'][] = young
      ? c.size === 'twig'
        ? v < 0.6 ? ['bud'] : v < 0.8 ? ['half'] : ['bud', 'bud']
        : v < 0.2 ? ['bud', 'bloom', 'side'] : v < 0.45 ? ['bud', 'bloom', 'half'] : v < 0.6 ? ['side', 'bloom'] : v < 0.75 ? ['bloom', 'bud'] : v < 0.88 ? ['bud', 'half', 'bud'] : ['half']
      : v < 0.3 ? ['side', 'bloom', 'bloom', 'bud']
      : v < 0.6 ? ['half', 'bloom', 'bloom', 'side']
      : v < 0.75 ? ['side', 'bloom', 'bloom']
      : ['bud', 'bloom', 'bloom', 'bloom', 'side'];
    if (rng() < 0.5) kinds.reverse();
    const n = kinds.length;
    const u = rng();
    const age = young ? 0 : u < 0.4 ? 0 : u < 0.75 ? 1 : 2;
    const peg = c.size === 'spur' ? 4.2 + rng() * 1.6 : c.size === 'tip' ? 2.4 : 2.2 + rng();
    const tip = Math.min(1.25, Math.max(0.8, c.wood * 0.32));
    const from = p(c.at.x + c.out.x * peg, c.at.y + c.out.y * peg);
    // the fan opens the way the spur points; those on top tip slightly to the light
    const base = Math.atan2(c.out.y - (c.out.y < 0.3 ? 0.2 : 0), c.out.x);
    const step = n > 1 ? (young ? 0.6 + rng() * 0.45 : 2.7 / (n - 1)) : 0;
    const own: (BlossomSpec & { front: number })[] = [];
    kinds.forEach((kind, i) => {
      let a = base + (i - (n - 1) / 2) * Math.min(step, 1.05) + (rng() - 0.5) * 0.25;
      const open = kind === 'bloom' || kind === 'side';
      const d = c.size === 'twig' ? 4 + rng() * 3 : young ? (open ? 12 : 7) + rng() * 8 : (open ? 17 : 19) + rng() * 5;
      const sag = d * (0.16 + rng() * 0.16); // the flower's weight
      // swing the stalk back toward the middle of the fan until it is clear of the wood
      const blocked = () => [0.5, 1].some((u) => TREE.clear(p(from.x + Math.cos(a) * d * u, from.y + Math.sin(a) * d * u + sag * u * u)) < (u < 1 ? 1 : open ? 1 : 3));
      for (let tries = 0; tries < 6 && blocked(); tries++) a += (base - a) * 0.3;
      if ((young || !open) && blocked()) return; // it would lie on the bark
      const e = p(from.x + Math.cos(a) * d, from.y + Math.sin(a) * d + sag);
      const k = p(from.x + (Math.cos(base) * 0.25 + Math.cos(a) * 0.4) * d, from.y + (Math.sin(base) * 0.25 + Math.sin(a) * 0.4) * d);
      const deg = (Math.atan2(e.y - k.y, e.x - k.x) * 180) / Math.PI; // the flower carries on along its stalk
      const tone = kind === 'bud' ? 'deep' : TONES[Math.min(2, Math.max(0, age + (kind === 'half' ? -1 : rng() < 0.25 ? 1 : 0)))];
      const r = kind === 'bud' ? 4.6 + rng() * 1.4 : kind === 'half' ? 9.5 + rng() * 2 : 11.5 + rng() * 3;
      const squash = 0.74 + rng() * 0.24;
      const jitter = [rng(), rng(), rng(), rng(), rng()];
      const spec = { x: e.x, y: e.y, r, rot: kind === 'bloom' ? jitter[2] * 360 : deg, tone, kind, jitter, calyx: kind === 'bud', tilt: kind === 'bloom' ? { dir: deg, squash } : undefined };
      if (c.size === 'bark' && i === 0 && open) {
        // on the far side of the branch, looking out over the top of it
        const along = kinds.length > 3 ? 19 : 15;
        const s = Math.cos(a) * -c.out.y + Math.sin(a) * c.out.x < 0 ? -1 : 1;
        behind.push({ ...spec, x: from.x - c.out.y * along * s + c.out.x * 4, y: from.y + c.out.x * along * s + c.out.y * 4 });
        return;
      }
      stalks.push(`M${f(from.x)} ${f(from.y)} Q${f(k.x)} ${f(k.y)} ${f(e.x)} ${f(e.y)}`);
      own.push({ ...spec, front: kind === 'bloom' ? squash : 0 });
    });
    if (!own.length) continue;
    spurs.push(spurPath(c.at, c.out, peg, c.size === 'tip' ? tip * 0.8 : Math.min(tip * 1.9, c.wood * 0.7), tip));
    // profiles and buds round the outside go behind, the flowers facing us most in front
    own.sort((q, w) => q.front - w.front);
    blooms.push(...own.map(({ front: _front, ...b }) => b));
  }
  return { blooms, behind, stalks, spurs };
}

/**
 * Tufts straight out of the bark of the big limbs and the upper trunk; none on the lower trunk. Grown apart from the crown, from
 * their own random stream, so changing one leaves the other as it was.
 */
function limbTufts(limbs: Limb[], strings: Pt[], rng: () => number) {
  const blooms: BlossomSpec[] = [];
  const stalks: string[] = [];
  const taken: { at: Pt; gap: number }[] = [];
  const f = (n: number) => n.toFixed(1);
  const open = (at: Pt, gap: number) =>
    at.x > -10 && at.y > -10 &&
    !strings.some((s) => at.y > s.y - 9 && Math.abs(at.x - s.x) < 15) &&
    !taken.some((o) => Math.hypot(o.at.x - at.x, o.at.y - at.y) < Math.max(gap, o.gap));

  const tuft = (at: Pt, out: Pt, full: number) => {
    const n = 1 + Math.floor(rng() * 1.7 + full * 3.2);
    const u = rng();
    const age = u < 0.5 ? 0 : u < 0.86 ? 1 : 2;
    const turn = rng() * Math.PI * 2;
    const own: (BlossomSpec & { front: number })[] = [];
    // stalks point at us, so they look short, and the flowers ring the bud they came from
    for (let i = 0; i < n; i++) {
      const a = turn + ((i + rng() * 0.4) * Math.PI * 2) / n;
      const d = (n < 2 ? 3 : n < 3 ? 8 : 10) + rng() * 4;
      const e = p(at.x + Math.cos(a) * d + out.x * 3, at.y + Math.sin(a) * d * 0.9 + out.y * 3 + 1.5);
      const squash = 0.78 + rng() * 0.22;
      const jitter = [rng(), rng(), rng(), rng(), rng()];
      const tone = TONES[Math.min(2, age + (rng() < 0.25 ? 1 : 0))];
      own.push({ x: e.x, y: e.y, r: 10.5 + rng() * 3.2, rot: rng() * 360, tone, kind: 'bloom', jitter, tilt: { dir: (a * 180) / Math.PI, squash }, front: squash });
    }
    // late ones reach out past the open flowers: half-open, in bud, or still in their scales
    const late = 1 + Math.floor(rng() * 2.4);
    for (let i = 0; i < late; i++) {
      const v = rng();
      const kind: BlossomSpec['kind'] = v < 0.3 ? 'half' : v < 0.75 ? 'bud' : 'scale';
      const a = Math.atan2(out.y + 0.35, out.x) + (rng() - 0.5) * 3.4;
      const d = kind === 'scale' ? 15 + rng() * 4 : 17 + rng() * 5;
      const e = p(at.x + Math.cos(a) * d, at.y + Math.sin(a) * d + 2);
      if (strings.some((o) => e.y > o.y - 9 && Math.abs(e.x - o.x) < 14)) continue; // not on a lantern's string
      const deg = (a * 180) / Math.PI;
      const r = kind === 'half' ? 8.5 + rng() * 1.5 : kind === 'bud' ? 4.4 + rng() * 1.2 : 4.4 + rng();
      own.push({ x: e.x, y: e.y, r, rot: deg, tone: kind === 'bud' ? 'deep' : TONES[Math.max(0, age - 1)], kind, jitter: [rng(), rng(), rng(), rng(), rng()], calyx: kind === 'bud', front: -1 });
      if (kind !== 'scale') stalks.push(`M${f(at.x)} ${f(at.y)} Q${f(at.x + Math.cos(a) * d * 0.5)} ${f(at.y + Math.sin(a) * d * 0.5 - 1.5)} ${f(e.x)} ${f(e.y)}`);
    }
    own.sort((q, w) => q.front - w.front);
    blooms.push(...own.map(({ front: _front, ...b }) => b));
  };

  const trunk = limbs[0];
  const onTrunk = (q: Pt) => {
    const n = trunk.path.pts.reduce((b, o, k) => (Math.hypot(o.x - q.x, o.y - q.y) < Math.hypot(trunk.path.pts[b].x - q.x, trunk.path.pts[b].y - q.y) ? k : b), 0);
    const o = trunk.path.pts[n];
    return Math.hypot(o.x - q.x, o.y - q.y) < trunk.width(trunk.path.cum[n] / trunk.path.len) / 2 + 34; // and room for the petals
  };
  for (const l of limbs.slice(1)) {
    const phase = rng() * 6;
    const n = Math.floor(l.path.len / 5);
    for (let i = 1; i < n; i++) {
      const t = (i + rng()) / n;
      const w = l.width(t);
      if (w < 11) continue;
      const [q, tan] = [pathAt(l.path, t), pathTan(l.path, t)];
      const s = t * l.path.len;
      const drift = 0.5 + 0.5 * Math.sin(s / 24 + phase) * Math.cos(s / 61 + phase * 2); // where they bunch up
      for (let k = 0; k < (w > 40 ? 3 : w > 18 ? 2 : 1); k++) {
        const side = rng() < 0.5 ? -1 : 1;
        const across = side * Math.sqrt(rng()) * 0.96; // more toward the edges, so the wood keeps its roundness
        const out = p(-tan.y * across, tan.x * across);
        const at = p(q.x + (out.x * w) / 2, q.y + (out.y * w) / 2);
        if (rng() > (0.08 + 0.8 * drift ** 1.5) || onTrunk(at) || !open(at, 25 + (1 - drift) * 22)) continue;
        taken.push({ at, gap: 20 });
        tuft(at, out, drift);
      }
    }
  }
  let odd = false;
  // then the upper trunk, and the feet of the limbs where they leave it
  for (const l of limbs.filter((o) => o.main)) {
    const reach = l === trunk ? l.path.len : Math.min(l.path.len, 130);
    for (let s = 4; s < reach; s += 4) {
      const t = s / l.path.len;
      const [q, tan] = [pathAt(l.path, t), pathTan(l.path, t)];
      const w = l.width(t);
      for (let k = 0; k < 3; k++) {
        const across = (rng() < 0.5 ? -1 : 1) * Math.sqrt(rng()) * 0.92;
        const out = p(-tan.y * across, tan.x * across);
        const at = p(q.x + (out.x * w) / 2, q.y + (out.y * w) / 2);
        if (at.y > BARE_BELOW || rng() > 0.6 || !open(at, 27 + rng() * 12)) continue;
        taken.push({ at, gap: 22 });
        const [had, stems] = [blooms.length, stalks.length];
        tuft(at, out, 0.3 + rng() * 0.6);
        // thin out down the trunk, then stop; grown first and dropped after, so the rest stay where they are
        if (at.y > THIN_BELOW && onTrunk(at) && (at.y > TRUNK_BARE || (odd = !odd))) {
          blooms.length = had;
          stalks.length = stems;
        }
      }
    }
  }
  return { blooms, stalks };
}

interface TreeSceneProps {
  onOpen: (id: LanternId, origin: { x: number; y: number }) => void;
}

const ANCHORS = LANTERNS.map((l) => {
  const pos = TREE.under(spread(l.x), l.hangTo - 40);
  return { ...l, pos, length: l.hangTo - pos.y };
});

const TUFTS = limbTufts(TREE.limbs, ANCHORS.map((a) => a.pos), mulberry32(5150));
const ART = makeBlossoms(dress(TREE.limbs, ANCHORS.map((a) => a.pos), mulberry32(8086)), mulberry32(2718));

/** Flowers on an opaque backing, so nothing behind them shows through their grainy petals. */
function Flowers({ specs }: { specs: BlossomSpec[] }) {
  return (
    <>
      <g fill="#fbf3e8">
        {specs.filter((b) => b.kind !== 'bud' && b.kind !== 'scale').map((b, i) => (
          <g key={i} transform={pose(b)}>
            {b.kind === 'bloom'
              ? b.jitter.map((j, k) => (
                  <path key={k} d={petalPath(b.r * 0.95)} transform={`rotate(${k * 72 + (j - 0.5) * 14}) scale(${0.88 + j * 0.22})`} />
                ))
              : sidePetals({ ...b, r: b.r * 0.95 }).map((q, k) => <path key={k} d={q.d} transform={q.transform} />)}
          </g>
        ))}
      </g>
      <g filter="url(#petalTex)">
        {specs.map((b, i) => (
          <Blossom key={i} {...b} />
        ))}
      </g>
    </>
  );
}

/** All the wood, trunk and branches, painted as ONE silhouette: every outline goes down first and
 *  every fill on top, so ink only shows around the outside and never cuts across a joint. */
export const Wood = memo(function Wood({ ground, shift }: { ground: number; shift: number }) {
  const trunk = useMemo(() => (SHOW_TRUNK ? buildTrunk(ground, shift) : null), [ground, shift]);
  const paths = <>{trunk && <path d={trunk.outline} />}<path d={TREE.wood} fillRule="evenodd" /></>;
  const twigs = [...TREE.twigs, ...ART.spurs].map((d, i) => <path key={i} d={d} />);

  return (
    <svg className="ground-svg" viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} preserveAspectRatio="xMinYMin meet" aria-hidden="true">
      <defs>
        {/* one wash for the whole tree, so the colour doesn't jump where branches meet */}
        <linearGradient id="barkFill" gradientUnits="userSpaceOnUse" x1="260" y1="0" x2="120" y2="480">
          <stop offset="0" stopColor="#7b5236" />
          <stop offset="1" stopColor="#5c3b24" />
        </linearGradient>
      </defs>
      <Flowers specs={ART.behind} />
      <g filter="url(#woodWarp)">
        <g fill="none" stroke="#33241b" strokeLinejoin="round">
          <g strokeWidth={1.2} opacity={0.4} transform="translate(1.6 1.2)">{paths}</g>
          <g strokeWidth={1.5} opacity={0.75}>{twigs}</g>
          <g strokeWidth={2.2} opacity={0.8}>{paths}</g>
        </g>
        {/* paper underneath, so the ink doesn't show through the grainy fill */}
        <g fill="var(--paper, #ece5d8)">{paths}{twigs}</g>
        <g fill="url(#barkFill)" filter="url(#barkTex)">{paths}{twigs}</g>
        <g fill="none" stroke="#33241b" strokeLinecap="round">
          {TREE.grain.map((g, i) => <path key={i} d={g.d} strokeWidth={g.w} strokeOpacity={g.o} />)}
          {TREE.ridges.map((d, i) => <path key={`r${i}`} d={d} strokeWidth={1.1} strokeOpacity={0.55} />)}
        </g>
        {trunk && <TrunkBark art={trunk} />}
      </g>
    </svg>
  );
});

/** Blossoms and lanterns, in front of the wood and the girl. */
/** The blossoms, in a layer of their own: they keep still, so the swaying lanterns don't make them redraw. */
export const Blooms = memo(function Blooms() {
  return (
    <svg className="ground-svg still-layer" viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} preserveAspectRatio="xMinYMin meet" aria-hidden="true">
      {/* tufts on the bark of the big wood, each with a soft shadow on it; the crown hangs in front */}
      <clipPath id="onWood"><path d={TREE.wood} clipRule="evenodd" /></clipPath>
      <g fill="#33241b" opacity={0.3} clipPath="url(#onWood)">
        {TUFTS.blooms.map((b, i) => (b.kind === 'bloom' ? <circle key={i} cx={b.x + 1.8} cy={b.y + 3} r={b.r * 0.9} /> : null))}
      </g>
      <g fill="none" stroke="#7f7140" filter="url(#woodWarp)">
        {TUFTS.stalks.map((d, i) => <path key={i} d={d} strokeWidth={1.4} />)}
      </g>
      <Flowers specs={TUFTS.blooms} />
      {/* flower stalks, warped with the wood so they stay on their spurs, then the flowers */}
      <g fill="none" stroke="#7f7140" filter="url(#woodWarp)">
        {ART.stalks.map((d, i) => <path key={i} d={d} strokeWidth={1.4} />)}
      </g>
      <Flowers specs={ART.blooms} />
    </svg>
  );
});

export default function TreeScene({ onOpen }: TreeSceneProps) {
  return (
    <svg className="tree-svg" viewBox="0 0 820 760" preserveAspectRatio="xMinYMin meet" role="group" aria-label="Cherry blossom branch with lanterns">
      <defs>
        <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="2.6" />
        </filter>
        {/* wobble for the wood: ink and fill move together, so the line stays on the edge */}
        <filter id="woodWarp" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="5" />
          <feDisplacementMap in="SourceGraphic" scale="4" />
        </filter>
        {/* grainy, pencil-and-wash texture for the bark */}
        <filter id="barkTex" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="8" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.7 0 0 0 0.55" result="grainA" />
          <feComposite in="SourceGraphic" in2="grainA" operator="in" />
        </filter>
        <filter id="petalTex" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="2" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.7 0 0 0 0.55" result="grainA" />
          <feComposite in="SourceGraphic" in2="grainA" operator="in" result="grained" />
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="6" result="warp" />
          <feDisplacementMap in="grained" in2="warp" scale="2.2" />
        </filter>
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

      {/* lanterns */}
      {ANCHORS.map((l) => (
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
