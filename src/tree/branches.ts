import { mulberry32, p, pathAt, pathTan, pathThrough, taperedPathOutline, type Path, type Pt } from './geometry';

/* ---------- how the tree grows ----------

   Nothing here is placed branch by branch, apart from the trunk and three big limbs. The rest grows:
   - Scaffold: one trunk that carries on up as the leader, with the big limbs leaving it one at a
     time, at different heights, never two from one spot.
   - Order: limbs carry branches, branches carry side shoots, side shoots carry twigs; each is
     shorter than the one it grows from, and shorter again toward that one's tip.
   - Side shoots leave on alternating sides, one to a node, at 35 to 65 degrees. Each holds its
     heading, with a slight elbow at every year's growth and a gentle turn up toward the light.
   - Space: branches compete for it. A shoot tries a few angles, takes the one with most open space
     ahead, and stops where it would run into other wood.
   - Thickness: every branch is as thick as the twigs it feeds, added up at each fork, so wood
     thins gradually from the trunk to the last twig.
   - Joints: all the wood is one shape. Where a branch leaves, the two run into each other (the
     branch collar) instead of being stuck on. */

export interface Limb {
  path: Path;
  width: (t: number) => number; // full width at t
  main: boolean; // set by hand (trunk and big limbs), rather than grown
}

interface Node extends Pt {
  parent: number;
  kids: number[];
  main: boolean;
  load: number; // twigs fed by this piece of wood
}

const TRUNK: Pt[] = [[-6, 482], [-6, 446], [-5, 400], [-1, 352], [7, 302], [17, 252], [27, 202], [36, 152], [50, 102], [66, 52], [80, 2], [92, -50]].map(([x, y]) => p(x, y));
// each limb: the height at which it leaves the trunk, then its line
const LIMBS: { leaves: number; line: Pt[] }[] = [
  { leaves: 338, line: [[34, 312], [82, 291], [140, 276], [200, 252], [262, 238], [322, 212], [380, 199], [436, 172], [488, 154]].map(([x, y]) => p(x, y)) },
  { leaves: 236, line: [[46, 208], [84, 176], [130, 150], [172, 116], [222, 92], [264, 56], [312, 34], [352, -4], [380, -40]].map(([x, y]) => p(x, y)) },
  { leaves: 170, line: [[14, 138], [-8, 104], [-40, 78]].map(([x, y]) => p(x, y)) },
];

/** How far the tree reaches across the page: 1 is its natural width, 1.25 a quarter wider. The lanterns move with it. */
const WIDE = 1.25;
// phones crop the right of the scene, so there the tree keeps its natural width (decided once, when the page loads)
const SPREAD = window.matchMedia('(max-width: 700px)').matches ? 1 : WIDE;
/** Where a point across the page ends up once the tree is spread; the trunk stays put. */
export const spread = (x: number) => x + (SPREAD - 1) * Math.max(0, x - 60);

const STEP = 6; // length of one growth step
/** By order: spacing of side shoots along the parent, length range, room to leave around them, and the shortest worth keeping. */
const ORDERS = [
  { every: 50, long: 172, short: 62, room: 25, least: 38 },
  { every: 31, long: 78, short: 34, room: 17, least: 20 },
  { every: 21, long: 34, short: 17, room: 12, least: 11 },
];
const TWIG = 0.8; // radius of the last twig
const TRUNK_R = 49; // radius of the trunk
const BASE_Y = 452; // the trunk below this is drawn by Trunk.tsx, which stretches to the ground

/** Is this part of the page meant to be filled by the crown? */
function inCrown(x: number, y: number) {
  if (y < -45 || x < -30 || x > 600) return false;
  if (y > 326 - Math.max(0, x - 330) * 0.5) return false; // rising toward the outer edge
  if (x < 150 && y > 235) return false; // clear under the big limb, by the trunk
  return ((x - 230) / 375) ** 2 + ((y - 120) / 235) ** 2 < 1 || x < 120;
}

function growNodes(): Node[] {
  const rng = mulberry32(20251);
  const nodes: Node[] = [];
  // nodes by square of the page, so a shoot only looks at the wood around it
  const BIN = 26;
  const bins = new Map<number, number[]>();
  const bin = (x: number, y: number) => Math.floor(x / BIN + 40) * 1000 + Math.floor(y / BIN + 40);
  const near = (q: Pt, hit: (i: number, d: number) => boolean) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const k of bins.get(bin(q.x + i * BIN, q.y + j * BIN)) ?? []) if (hit(k, Math.hypot(nodes[k].x - q.x, nodes[k].y - q.y))) return true;
    }
    return false;
  };
  const add = (q: Pt, parent: number, main: boolean) => {
    nodes.push({ x: q.x, y: q.y, parent, kids: [], main, load: 0 });
    if (parent >= 0) nodes[parent].kids.push(nodes.length - 1);
    const b = bin(q.x, q.y);
    bins.set(b, [...(bins.get(b) ?? []), nodes.length - 1]);
    return nodes.length - 1;
  };
  // lay a hand-set line down as growth steps
  const lay = (line: Pt[], from: number) => {
    const path = pathThrough(line);
    const n = Math.round(path.len / STEP);
    const ids = from < 0 ? [] : [from];
    for (let i = from < 0 ? 0 : 1; i <= n; i++) ids.push(add(pathAt(path, i / n), ids[ids.length - 1] ?? -1, true));
    return ids;
  };
  const trunk = lay(TRUNK, -1);
  const axes: { ids: number[]; order: number; bare: number }[] = [{ ids: trunk, order: 0, bare: 340 }];
  for (const { leaves, line } of LIMBS) {
    const at = trunk.reduce((b, i) => (Math.abs(nodes[i].y - leaves) < Math.abs(nodes[b].y - leaves) ? i : b), 0);
    axes.push({ ids: lay([p(nodes[at].x, nodes[at].y), ...line], at), order: 0, bare: 92 });
  }

  /** Try a shoot from node `at`; it runs until it is long enough, or meets other wood or the crown's edge. */
  const reach = (at: number, heading: number, len: number, room: number, family: Set<number>) => {
    const pts: Pt[] = [];
    let a = heading;
    let q: Pt = nodes[at];
    let bend = rng() < 0.5 ? -1 : 1;
    for (let d = 0; d < len; d += STEP) {
      if (pts.length % 4 === 3) a += (bend = -bend) * (0.1 + rng() * 0.16); // an elbow at each year's growth
      // lift toward the light, more for shoots that hang down
      let up = -Math.PI / 2 - a;
      up = Math.atan2(Math.sin(up), Math.cos(up));
      a += Math.sign(up) * Math.min(Math.abs(up), 0.012 + (Math.sin(a) > 0 ? 0.035 : 0));
      q = p(q.x + Math.cos(a) * STEP, q.y + Math.sin(a) * STEP);
      if (!inCrown(q.x, q.y)) break;
      // its own parent doesn't count while it is getting clear of it
      const gap = room * Math.min(1, 0.5 + d / 50);
      if (near(q, (i, far) => far < gap && !(family.has(i) && d < 42))) break;
      pts.push(q);
    }
    return pts;
  };

  for (let round = 0; round < ORDERS.length; round++) {
    const { every, long, short, room, least } = ORDERS[round];
    // every branch of this order takes turns, so none of them grabs all the space
    const slots: { ids: number[]; k: number; side: number; along: number }[] = [];
    for (const { ids, bare } of axes.filter((x) => x.order <= round)) {
      let side = rng() < 0.5 ? -1 : 1;
      const n = ids.length - 1;
      for (let d = bare + rng() * every * 0.4; d < n * STEP - 6; d += every * (0.75 + rng() * 0.5)) {
        slots.push({ ids, k: Math.round(d / STEP), side: (side = -side), along: d / (n * STEP) });
      }
    }
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    for (const { ids, k, side, along } of slots) {
      const at = ids[k];
      if (!at || k < 1 || k >= ids.length - 1) continue;
      if ([-2, -1, 0, 1, 2].some((o) => (nodes[ids[k + o]]?.kids.length ?? 0) > 1)) continue; // one shoot to a node
      const [b, c] = [nodes[ids[k - 1]], nodes[ids[k + 1]]];
      const line = Math.atan2(c.y - b.y, c.x - b.x);
      const parentLen = (ids.length - 1) * STEP;
      const len = Math.min(long, Math.max(short, parentLen * 0.62 * (1 - 0.6 * along))) * (0.8 + rng() * 0.35);
      const family = new Set(ids);
      let best: Pt[] = [];
      for (const s of [side, -side]) {
        for (const deg of [44, 54, 36, 64]) {
          const pts = reach(at, line + s * ((deg + (rng() - 0.5) * 8) * Math.PI) / 180, len, room, family);
          if (pts.length > best.length * 1.15) best = pts;
        }
        if (best.length * STEP > len * 0.7) break; // room enough on its own side
      }
      if (best.length * STEP < least) continue;
      const fresh = [at];
      for (const q of best) fresh.push(add(q, fresh[fresh.length - 1], false));
      axes.push({ ids: fresh, order: round + 1, bare: 14 + round * -2 });
    }
  }
  for (const n of nodes) n.x = spread(n.x);
  // twigs fed, from the tips back to the root
  // (the trunk also feeds the half of the crown that is off the page, so it is thicker than what shows)
  const unseen = trunk.find((i) => nodes[i].y < 346)!;
  const tips = nodes.filter((n) => !n.kids.length).length;
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    if (i === unseen) n.load += tips * 0.75;
    n.load += n.kids.length ? 0.035 : 1;
    if (n.parent >= 0) nodes[n.parent].load += n.load;
  }
  return nodes;
}

/** Follow the thickest wood from each fork, so a branch reads as one line and the rest leave it. */
function toLimbs(nodes: Node[]) {
  const power = Math.log(TRUNK_R / TWIG) / Math.log(nodes[0].load);
  const radius = (n: Node) => TWIG * Math.max(1, n.load) ** power;
  const limbs: Limb[] = [];
  const queue: { start: number; first: number }[] = [{ start: -1, first: 0 }];
  while (queue.length) {
    const { start, first } = queue.shift()!;
    const ids: number[] = [];
    let at = first;
    for (;;) {
      ids.push(at);
      const kids = [...nodes[at].kids].sort((a, b) => nodes[b].load - nodes[a].load);
      // the trunk keeps to its own line; elsewhere the thicker one leads
      const lead = first === 0 ? nodes[at].kids[0] : kids[0];
      for (const k of nodes[at].kids) if (k !== lead) queue.push({ start: at, first: k });
      if (lead === undefined) break;
      at = lead;
    }
    if (ids.length < 3 && start >= 0) continue;
    const raw = (start >= 0 ? [start, ...ids] : ids).map((i) => p(nodes[i].x, nodes[i].y));
    // ease the small steps into a line with soft elbows
    let pts = raw;
    for (let k = 0; k < 2; k++) pts = pts.map((q, i) => (i === 0 || i === pts.length - 1 ? q : p((pts[i - 1].x + q.x * 2 + pts[i + 1].x) / 4, (pts[i - 1].y + q.y * 2 + pts[i + 1].y) / 4)));
    const path = pathThrough(pts);
    // thickness, blended along the wood so it doesn't step at each fork
    const rs = ids.map((i) => radius(nodes[i]));
    if (start >= 0) rs.unshift(rs[0]);
    const soft = rs.map((_, i) => {
      const span = Math.min(6, i, rs.length - 1 - i);
      let sum = 0;
      for (let j = i - span; j <= i + span; j++) sum += rs[j];
      return sum / (2 * span + 1);
    });
    const width = (t: number) => {
      const u = Math.min(1, Math.max(0, t)) * (soft.length - 1);
      const i = Math.min(soft.length - 2, Math.floor(u));
      return 2 * (soft[i] + (soft[i + 1] - soft[i]) * (u - i));
    };
    limbs.push({ path, width, main: nodes[first].main });
  }
  return limbs;
}

/* ---------- one skin over all the wood ----------
   A grid of distances to the nearest wood, where a branch and its parent are blended at the joint;
   the outline is the line where that distance is zero. */
const CELL = 2;
const [GX, GY, GW, GH] = [-44, -60, Math.ceil((spread(648) + 44) / 2), Math.round((BASE_Y + 60) / 2) + 1];
const THIN = 1.7; // twigs thinner than this are drawn as strokes of their own

function skin(limbs: Limb[]) {
  const field = new Float32Array(GW * GH).fill(1e3);
  const own = new Float32Array(GW * GH).fill(1e3);
  const rng = mulberry32(77);
  for (const l of limbs) {
    const steps = Math.max(2, Math.ceil(l.path.len / 4));
    const pts: { x: number; y: number; r: number }[] = [];
    let swell = 0;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const r = l.width(t) / 2;
      if (r < THIN) break;
      swell = swell * 0.85 + (rng() - 0.5) * 0.035; // the edge undulates a little
      const q = pathAt(l.path, t);
      pts.push({ ...q, r: r * (1 + swell) });
    }
    if (pts.length < 2) continue;
    const joint = l === limbs[0] ? null : pts[0];
    const blend = joint ? 5 + joint.r * 2.1 : 0;
    const pad = blend + 6;
    let [bx0, by0, bx1, by1] = [GW, GH, -1, -1];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const [vx, vy] = [b.x - a.x, b.y - a.y];
      const vv = vx * vx + vy * vy || 1;
      const m = Math.max(a.r, b.r) + pad;
      const x0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - m - GX) / CELL));
      const x1 = Math.min(GW - 1, Math.ceil((Math.max(a.x, b.x) + m - GX) / CELL));
      const y0 = Math.max(0, Math.floor((Math.min(a.y, b.y) - m - GY) / CELL));
      const y1 = Math.min(GH - 1, Math.ceil((Math.max(a.y, b.y) + m - GY) / CELL));
      [bx0, by0, bx1, by1] = [Math.min(bx0, x0), Math.min(by0, y0), Math.max(bx1, x1), Math.max(by1, y1)];
      for (let gy = y0; gy <= y1; gy++) {
        for (let gx = x0; gx <= x1; gx++) {
          const [x, y] = [GX + gx * CELL, GY + gy * CELL];
          const u = Math.min(1, Math.max(0, ((x - a.x) * vx + (y - a.y) * vy) / vv));
          const d = Math.hypot(x - a.x - vx * u, y - a.y - vy * u) - (a.r + (b.r - a.r) * u);
          const k = gy * GW + gx;
          if (d < own[k]) own[k] = d;
        }
      }
    }
    for (let gy = by0; gy <= by1; gy++) {
      for (let gx = bx0; gx <= bx1; gx++) {
        const k = gy * GW + gx;
        const d = own[k];
        own[k] = 1e3; // clear for the next branch
        if (d > 900) continue;
        const f = field[k];
        let v = Math.min(f, d);
        if (joint && Math.abs(f - d) < blend) {
          const away = Math.hypot(GX + gx * CELL - joint.x, GY + gy * CELL - joint.y);
          const s = blend * Math.max(0, 1 - Math.max(0, away - joint.r * 2) / (joint.r * 4 + 22));
          const h = s > 0 ? Math.max(0, s - Math.abs(f - d)) / s : 0;
          v -= (h * h * s) / 4;
        }
        field[k] = v;
      }
    }
  }
  return field;
}

const sample = (field: Float32Array, x: number, y: number) => {
  const gx = Math.round((x - GX) / CELL);
  const gy = Math.round((y - GY) / CELL);
  return gx < 0 || gy < 0 || gx >= GW || gy >= GH ? 1e3 : field[gy * GW + gx];
};

/** Marching squares: the zero line of the field, as closed loops. */
function contour(field: Float32Array): string {
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= GW || y >= GH ? 50 : field[y * GW + x]);
  const next = new Map<string, { to: string; q: Pt }>();
  // a point on the edge between two grid corners, named so neighbouring squares agree on it
  const cut = (x0: number, y0: number, x1: number, y1: number) => {
    const [a, b] = [at(x0, y0), at(x1, y1)];
    const u = Math.min(0.98, Math.max(0.02, a / (a - b)));
    const name = x0 < x1 || y0 < y1 ? `${x0},${y0},${x1},${y1}` : `${x1},${y1},${x0},${y0}`;
    return { name, q: p(GX + (x0 + (x1 - x0) * u) * CELL, GY + (y0 + (y1 - y0) * u) * CELL) };
  };
  for (let y = -1; y < GH; y++) {
    for (let x = -1; x < GW; x++) {
      const c = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
      const inside = c.map(([i, j]) => at(i, j) < 0);
      const enters: ReturnType<typeof cut>[] = [];
      const leaves: ReturnType<typeof cut>[] = [];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        if (inside[i] === inside[j]) continue;
        (inside[i] ? leaves : enters).push(cut(c[i][0], c[i][1], c[j][0], c[j][1]));
      }
      leaves.forEach((s, i) => next.set(s.name, { to: enters[i % enters.length].name, q: s.q }));
    }
  }
  const loops: string[] = [];
  while (next.size) {
    const first = next.keys().next().value as string;
    const pts: Pt[] = [];
    for (let k: string | undefined = first; k !== undefined && next.has(k);) {
      const e: { to: string; q: Pt } = next.get(k)!;
      pts.push(e.q);
      next.delete(k);
      k = e.to;
    }
    if (pts.length < 8) continue;
    // average out the grid, then drop the points that add nothing
    let soft = pts;
    for (let r = 0; r < 2; r++) soft = soft.map((q, i) => {
      const [a, b] = [soft[(i + soft.length - 1) % soft.length], soft[(i + 1) % soft.length]];
      return p((a.x + q.x * 2 + b.x) / 4, (a.y + q.y * 2 + b.y) / 4);
    });
    loops.push(`M${thin(soft, 0.16).map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' L')}Z`);
  }
  return loops.join(' ');
}

/** Ramer–Douglas–Peucker, without recursion. */
function thin(pts: Pt[], tol: number): Pt[] {
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [vx, vy] = [pts[b].x - pts[a].x, pts[b].y - pts[a].y];
    const l = Math.hypot(vx, vy);
    let far = 0;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const [wx, wy] = [pts[i].x - pts[a].x, pts[i].y - pts[a].y];
      const d = l < 0.01 ? Math.hypot(wx, wy) : Math.abs(wx * vy - wy * vx) / l;
      if (d > far) {
        far = d;
        at = i;
      }
    }
    if (far > tol) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Bark lines running with the growth: many on the big wood, turning out of the trunk along each limb. */
function grainOf(limbs: Limb[], field: Float32Array) {
  const rng = mulberry32(3307);
  const lines: { d: string; w: number; o: number }[] = [];
  const f = (n: number) => n.toFixed(1);
  for (const l of limbs) {
    const w0 = l.width(0);
    if (w0 < 7) continue;
    const n = Math.round(w0 / 6.5) + 1;
    for (let i = 0; i < n; i++) {
      const k = -0.86 + (1.72 * (i + 0.2 + rng() * 0.6)) / n; // how far across the wood
      let d = (l === limbs[0] ? 0 : w0 * 0.95) + rng() * 40; // a limb's grain starts where it comes out of the trunk
      while (d < l.path.len - 12) {
        const end = Math.min(l.path.len, d + 22 + rng() * 60);
        const pts: string[] = [];
        for (let s = d; s <= end; s += 6) {
          const t = s / l.path.len;
          if (l.width(t) < (i % 2 ? w0 * 0.62 : 6)) break; // fewer lines as the wood narrows
          const [q, tan] = [pathAt(l.path, t), pathTan(l.path, t)];
          const off = (l.width(t) / 2) * k + (rng() - 0.5) * 1.2;
          const [x, y] = [q.x - tan.y * off, q.y + tan.x * off];
          if (sample(field, x, y) > -1.6 || y > BASE_Y - 2) break;
          pts.push(`${f(x)} ${f(y)}`);
        }
        if (pts.length > 2) lines.push({ d: `M${pts.join(' L')}`, w: 0.7 + rng() * 0.5, o: 0.26 + rng() * 0.28 });
        d = end + 14 + rng() * (w0 > 40 ? 40 : 90);
      }
    }
  }
  return lines;
}

/** The ridge of wrinkled bark that runs down from the crotch of each big joint. */
function ridgesOf(limbs: Limb[], field: Float32Array) {
  const out: string[] = [];
  const f = (n: number) => n.toFixed(1);
  for (const l of limbs.slice(1)) {
    const r = l.width(0) / 2;
    if (r < 6) continue;
    const a = pathAt(l.path, 0);
    const [ta, near] = [pathTan(l.path, Math.min(1, (r * 2.5) / l.path.len)), limbs.find((o) => o !== l && o.path.pts.some((q) => Math.hypot(q.x - a.x, q.y - a.y) < 4))];
    if (!near) continue;
    const i = near.path.pts.reduce((b, q, j) => (Math.hypot(q.x - a.x, q.y - a.y) < Math.hypot(near.path.pts[b].x - a.x, near.path.pts[b].y - a.y) ? j : b), 0);
    const tb = pathTan(near.path, Math.min(1, near.path.cum[i] / near.path.len + (r * 2.5) / near.path.len));
    const bl = Math.hypot(ta.x + tb.x, ta.y + tb.y) || 1;
    const dir = p((ta.x + tb.x) / bl, (ta.y + tb.y) / bl);
    let d = 0;
    while (d < 160 && sample(field, a.x + dir.x * d, a.y + dir.y * d) < 0) d += 2;
    if (d >= 160) continue;
    const len = Math.min(d * 0.7, 12 + r * 1.4);
    for (const s of [-0.22, 0.04, 0.3]) {
      const from = p(a.x + dir.x * (d - 3) - dir.y * s * r, a.y + dir.y * (d - 3) + dir.x * s * r);
      const to = p(from.x - dir.x * len * (1 - Math.abs(s)) - dir.y * s * r * 0.9, from.y - dir.y * len * (1 - Math.abs(s)) + dir.x * s * r * 0.9);
      const bow = p((from.x + to.x) / 2 - dir.y * r * 0.16, (from.y + to.y) / 2 + dir.x * r * 0.16);
      if (sample(field, from.x, from.y) < -1) out.push(`M${f(from.x)} ${f(from.y)} Q${f(bow.x)} ${f(bow.y)} ${f(to.x)} ${f(to.y)}`);
    }
  }
  return out;
}

export const TREE = (() => {
  const limbs = toLimbs(growNodes());
  const field = skin(limbs);
  const rng = mulberry32(616);
  // the fine ends, each starting a little inside the wood it grows from
  const twigs = limbs.flatMap((l) => {
    let t = 0;
    while (t < 1 && l.width(t) / 2 >= THIN) t += 4 / l.path.len;
    if (t >= 1) return [];
    const from = Math.max(0, t - 9 / l.path.len);
    const n = Math.max(3, Math.ceil(((1 - from) * l.path.len) / 4));
    const part = pathThrough(Array.from({ length: n + 1 }, (_, i) => pathAt(l.path, from + ((1 - from) * i) / n)));
    return [taperedPathOutline(part, (u) => Math.max(0.9, l.width(from + (1 - from) * u) * (1 - 0.5 * u * u)), rng)];
  });
  return {
    limbs,
    wood: contour(field),
    twigs,
    grain: grainOf(limbs, field),
    ridges: ridgesOf(limbs, field),
    /** Distance from a point to the nearest wood; negative inside it. */
    clear: (q: Pt) => sample(field, q.x, q.y),
    /** The underside of the lowest sturdy branch at x, or as near to it as there is one, where a string can be tied. */
    under(x: number, above: number): Pt {
      for (let off = 0; off < 60; off += 3) {
        for (const at of [x + off, x - off]) {
          for (let y = above; y > 40; y -= CELL) {
            if (sample(field, at, y) >= 0) continue;
            let top = y;
            while (sample(field, at, top) < 0 && top > GY) top -= CELL;
            if (y - top >= 5) return p(at, y - 1);
            y = top;
          }
        }
      }
      return p(x, 0);
    },
  };
})();
