import { mulberry32, type Pt } from './geometry';

/** Set to false to remove the trunk; the girl, grass and fallen blossoms stay. */
export const SHOW_TRUNK = true;

/* The lower trunk, which stretches to wherever the ground is. Everything above it (the upper trunk
   and all the branches) grows in branches.ts, and both are drawn as one silhouette (see Wood in
   TreeScene). It isn't a post: a burl with an old knot, then a nearly upright foot with a small
   flare at the roots. Most of it is off the left of the page; only its right-hand side shows. */

const f = (n: number) => n.toFixed(1);
const pt = ([x, y]: number[]): Pt => ({ x, y });
const lerp = (a: Pt, b: Pt, k: number): Pt => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

/** Catmull-Rom spline through the points, as SVG curves (without the opening M). */
function spline(pts: Pt[]) {
  let d = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[i];
    const c = pts[i + 1];
    const e = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${f(b.x + (c.x - a.x) / 6)} ${f(b.y + (c.y - a.y) / 6)} ${f(c.x - (e.x - b.x) / 6)} ${f(c.y - (e.y - b.y) / 6)} ${f(c.x)} ${f(c.y)}`;
  }
  return d;
}
const line = (pts: Pt[]) => `M${f(pts[0].x)} ${f(pts[0].y)}${spline(pts)}`;

/** Even samples (by length) along a polyline, so two edges can be blended point by point. */
function resample(pts: Pt[], n: number): Pt[] {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  let j = 1;
  return Array.from({ length: n + 1 }, (_, i) => {
    const d = (cum[cum.length - 1] * i) / n;
    while (j < pts.length - 1 && cum[j] < d) j++;
    return lerp(pts[j - 1], pts[j], (d - cum[j - 1]) / (cum[j] - cum[j - 1] || 1));
  });
}

const BURL_Y = 446; // everything above this is fixed to the limb; below it stretches to reach the ground

const COLLAR = [[42.5, 438], [43, BURL_Y]].map(pt); // meets the upper trunk

/** The trunk's outline and bark. `shift` widens the foot, to meet her back wherever she sits. */
export function buildTrunk(ground: number, shift: number) {
  const rng = mulberry32(3307);
  const waist = ground - 200;
  const at = (x: number, k: number): Pt => ({ x, y: BURL_Y + (waist - BURL_Y) * k });
  const up = (x: number, dy: number): Pt => ({ x: x + 0.3 * shift * Math.min(1, Math.max(0, (250 - dy) / 165)) ** 1.2, y: ground - dy });
  // burl, then nearly straight down, with a small root flare
  const lower = [at(46, 0.24), at(45, 0.5), at(41, 0.76), up(41, 194), up(43, 150), up(45, 100), up(49, 56), up(58, 24), up(76, 8), up(98, 0)];
  const edge = [...COLLAR, ...lower];
  const outline = `${line(edge)} L60 ${f(ground + 4)} L-40 ${f(ground + 5)} L-40 438Z`;

  // the grain runs between the visible edge and the far side
  const N = 46;
  const right = resample([...edge].reverse(), N);
  const heart = resample([{ x: 20, y: ground }, at(2, 1), at(4, 0.5), { x: 2, y: 440 }], N);
  const far = resample([{ x: -20, y: ground }, at(-24, 1), at(-24, 0.5), { x: -26, y: 440 }], N);

  const grain: { d: string; w: number; o: number }[] = [];
  const flow = (a: Pt[], b: Pt[], count: number, last: number) => {
    for (let i = 0; i < count; i++) {
      const k = 0.06 + ((i + rng() * 0.8) / count) * 0.88;
      let s = 1 + Math.floor(rng() * 8);
      const stop = last - Math.floor(rng() * 16); // they run out at different places, not all in a row
      // each line is laid in a few broken strokes, the way a dry brush skips
      while (s < stop) {
        const e = Math.min(stop, s + 5 + Math.floor(rng() * 13));
        const pts: Pt[] = [];
        for (let j = s; j <= e; j += 2) {
          const q = lerp(a[j], b[j], k);
          pts.push({ x: q.x + (rng() - 0.5) * 1.8, y: q.y + (rng() - 0.5) * 1.8 });
        }
        if (pts.length > 2) grain.push({ d: line(pts), w: 0.7 + rng() * 0.6, o: 0.3 + rng() * 0.3 });
        s = e + 2 + Math.floor(rng() * 9);
      }
    }
  };
  flow(right, heart, 7, N - 1);
  flow(heart, far, 4, N - 1);

  // short sideways marks (lenticels), the giveaway of cherry bark
  const marks: string[] = [];
  for (let i = 0; i < 24; i++) {
    const j = 6 + Math.floor(rng() * (N - 10));
    const q = lerp(right[j], heart[j], 0.12 + rng() * 0.9);
    const across = Math.atan2(heart[j].y - right[j].y, heart[j].x - right[j].x) + Math.PI;
    const w = 4 + rng() * 7;
    const [dx, dy] = [Math.cos(across) * w, Math.sin(across) * w];
    marks.push(`M${f(q.x)} ${f(q.y)} q${f(dx / 2)} ${f(dy / 2 + 1.2)} ${f(dx)} ${f(dy)}`);
  }

  // an old knot, where a lower branch was lost
  const ky = BURL_Y + (waist - BURL_Y) * 0.22;
  const knot = [
    `M14 ${f(ky)} C14 ${f(ky - 10)} 20 ${f(ky - 15)} 26 ${f(ky - 13)} C33 ${f(ky - 11)} 35 ${f(ky - 2)} 32 ${f(ky + 7)} C29 ${f(ky + 15)} 20 ${f(ky + 15)} 16 ${f(ky + 9)}`,
    `M19 ${f(ky + 1)} C19 ${f(ky - 6)} 23 ${f(ky - 9)} 26 ${f(ky - 7)} C30 ${f(ky - 4)} 29 ${f(ky + 5)} 26 ${f(ky + 8)} C23 ${f(ky + 10)} 20 ${f(ky + 7)} 19 ${f(ky + 1)}Z`,
  ];
  const hollow = knot[1];
  // the shaded side: a wash down the right edge, deepest in the crook under the limb
  const shade = `${line(edge)} L${f(edge[edge.length - 1].x - 60)} ${f(ground + 4)}${spline([...edge].reverse().slice(3).map((q, i, all) => {
    const k = Math.sin((Math.PI * i) / (all.length - 1));
    return { x: q.x - 14 * k, y: q.y - 7 * k };
  }))}Z`;
  return { outline, grain, marks, knot, hollow, shade };
}

/** Bark drawn over the trunk's fill. */
export function TrunkBark({ art }: { art: ReturnType<typeof buildTrunk> }) {
  return (
    <>
      <path d={art.shade} fill="#33241b" fillOpacity={0.16} />
      <path d={art.hollow} fill="#33241b" fillOpacity={0.45} />
      <g fill="none" stroke="#33241b" strokeLinecap="round">
        {art.grain.map((g, i) => <path key={i} d={g.d} strokeWidth={g.w} strokeOpacity={g.o} />)}
        {art.marks.map((d, i) => <path key={`m${i}`} d={d} strokeWidth={1.3} strokeOpacity={0.38} />)}
        {art.knot.map((d, i) => <path key={`k${i}`} d={d} strokeWidth={1.1} strokeOpacity={0.6} />)}
      </g>
    </>
  );
}
