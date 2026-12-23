import { memo } from 'react';

export interface BlossomSpec {
  x: number;
  y: number;
  r: number;
  rot: number;
  tone: 'deep' | 'pink' | 'white' | 'blush' | 'lightRed' | 'paleRed'; // the red tones are for blossoms painted on the lanterns
  kind: 'bloom' | 'side' | 'half' | 'bud' | 'scale'; // scale = a bud still in its brown winter scales, colour just showing; side = open, seen in profile; half = still opening
  jitter: number[]; // per-petal random values in [0, 1)
  tilt?: { dir: number; squash: number }; // turned away from us: flattened along `dir` (degrees)
  calyx?: boolean; // buds on the tree: a plump bud sitting in its reddish calyx
}

const FILL = {
  deep: '#e693a6',
  pink: '#f2b6c1',
  blush: '#f8d3d9',
  white: '#fffaf4',
  lightRed: '#f4a59c',
  paleRed: '#f8c3bb',
} as const;

const isRed = (tone: BlossomSpec['tone']) => tone === 'lightRed' || tone === 'paleRed';

/** One cherry-blossom petal pointing along +x, with the little notch at its tip. */
export function petalPath(r: number) {
  const a = (n: number) => (n * r).toFixed(1);
  return [
    'M0 0',
    `C${a(0.3)} ${a(-0.46)} ${a(0.8)} ${a(-0.52)} ${a(0.98)} ${a(-0.16)}`,
    `L${a(0.84)} 0`,
    `L${a(0.98)} ${a(0.16)}`,
    `C${a(0.8)} ${a(0.52)} ${a(0.3)} ${a(0.46)} 0 0Z`,
  ].join(' ');
}

/** Petals of a flower seen from the side, fanning out of the calyx along +x: far ones first, near ones last. */
export function sidePetals({ kind, r, jitter }: BlossomSpec) {
  const fan =
    kind === 'half'
      ? [{ a: -21, l: 0.88, w: 0.62 }, { a: 21, l: 0.88, w: 0.62 }, { a: 0, l: 0.96, w: 0.8, near: true }]
      : [
          { a: -30, l: 0.92, w: 0.85 },
          { a: 28, l: 0.94, w: 0.85 },
          { a: -66, l: 0.96, w: 0.66, near: true },
          { a: 66, l: 0.94, w: 0.66, near: true },
          { a: 2, l: 0.7, w: 1, near: true },
        ];
  return fan.map(({ a, l, w, near = false }, i) => {
    const j = (jitter[i] ?? 0.5) - 0.5;
    return { near, d: petalPath(r), transform: `rotate(${(a + j * 12).toFixed(1)}) scale(${(l + j * 0.12).toFixed(2)} ${w})` };
  });
}

/** The reddish tube and pointed sepals that join a flower to its stalk. */
function Calyx({ r }: { r: number }) {
  return (
    <path
      d={`M${-r * 0.42} ${-r * 0.07} Q${-r * 0.1} ${-r * 0.2} ${r * 0.3} ${-r * 0.3} L${r * 0.12} ${-r * 0.06} L${r * 0.36} 0 L${r * 0.12} ${r * 0.06} L${r * 0.3} ${r * 0.3} Q${-r * 0.1} ${r * 0.2} ${-r * 0.42} ${r * 0.07}Z`}
      fill="#a3565a"
      stroke="#5f3335"
      strokeWidth={0.6}
      strokeOpacity={0.7}
      strokeLinejoin="round"
    />
  );
}

/** Position and pose of a flower; shared with the opaque backing drawn under it. */
export const pose = ({ x, y, rot, tilt }: BlossomSpec) =>
  `translate(${x} ${y}) ${tilt ? `rotate(${tilt.dir}) scale(${tilt.squash} 1) rotate(${rot - tilt.dir})` : `rotate(${rot})`}`;

function Blossom(spec: BlossomSpec) {
  const { x, y, r, rot, tone, kind, jitter } = spec;
  if (kind === 'scale') {
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot})`} strokeLinejoin="round">
        <path d={`M${r * 0.5} ${-r * 0.4} Q${r * 1.35} ${-r * 0.34} ${r * 1.7} 0 Q${r * 1.35} ${r * 0.34} ${r * 0.5} ${r * 0.4}Z`} fill={FILL.deep} stroke="#7d4b4f" strokeWidth={0.6} />
        <path d={`M0 ${-r * 0.32} Q${r * 0.55} ${-r * 0.7} ${r * 1.15} ${-r * 0.2} L${r * 0.95} 0 L${r * 1.15} ${r * 0.2} Q${r * 0.55} ${r * 0.7} 0 ${r * 0.32}Z`} fill="#8d6a3f" stroke="#3f2a1c" strokeWidth={0.7} />
        <path d={`M${r * 0.1} ${-r * 0.1} Q${r * 0.5} ${-r * 0.2} ${r * 0.72} ${r * 0.12}`} fill="none" stroke="#3f2a1c" strokeWidth={0.5} strokeOpacity={0.7} />
      </g>
    );
  }
  if (kind === 'bud' && spec.calyx) {
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot})`}>
        <path
          d={`M0 0 C${r * 0.15} ${-r * 0.62} ${r * 0.95} ${-r * 0.6} ${r * 1.4} 0 C${r * 0.95} ${r * 0.6} ${r * 0.15} ${r * 0.62} 0 0Z`}
          fill={FILL[tone]}
          stroke="#7d4b4f"
          strokeWidth={0.8}
          strokeOpacity={0.65}
        />
        {/* the edge of the outer petal, wrapped round the rest */}
        <path d={`M${r * 0.35} ${-r * 0.36} Q${r * 0.95} ${-r * 0.05} ${r * 1.3} 0`} fill="none" stroke="#7d4b4f" strokeWidth={0.6} strokeOpacity={0.5} />
        <Calyx r={r * 1.15} />
      </g>
    );
  }
  if (kind === 'side' || kind === 'half') {
    const petals = sidePetals(spec);
    const draw = (near: boolean) =>
      petals
        .filter((q) => q.near === near)
        .map((q, i) => <path key={i} d={q.d} transform={q.transform} fill={FILL[tone]} stroke="#7d4b4f" strokeWidth={0.85} strokeOpacity={0.6} />);
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot})`}>
        {draw(false)}
        {kind === 'side' &&
          [-24, -9, 5, 20].map((a, i) => {
            const len = r * (0.86 + (jitter[i] ?? 0.5) * 0.18);
            const ex = Math.cos((a * Math.PI) / 180) * len;
            const ey = Math.sin((a * Math.PI) / 180) * len;
            return (
              <g key={i}>
                <line x2={ex} y2={ey} stroke="#9b4a55" strokeWidth={0.6} strokeOpacity={0.8} />
                <circle cx={ex} cy={ey} r={0.9} fill="#6e3036" />
              </g>
            );
          })}
        {draw(true)}
        <Calyx r={r * 0.8} />
      </g>
    );
  }
  if (kind === 'bud') {
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot})`}>
        <path
          d={`M0 0 Q${r * 0.5} ${-r * 0.55} ${r * 1.1} 0 Q${r * 0.5} ${r * 0.55} 0 0Z`}
          fill={isRed(tone) ? FILL[tone] : tone === 'white' ? FILL.blush : FILL.pink}
          stroke="#7d4b4f"
          strokeWidth={0.7}
          strokeOpacity={0.55}
        />
        <path d={`M-1 0 L${r * 0.35} ${-r * 0.22} M-1 0 L${r * 0.35} ${r * 0.22}`} stroke="#5d4a30" strokeWidth={0.9} />
      </g>
    );
  }

  const petal = petalPath(r);
  const stamens = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const a = (i * 45 + jitter[0] * 30) * (Math.PI / 180);
    const len = r * (0.34 + (jitter[i % 5] ?? 0.5) * 0.12);
    return [(Math.cos(a) * len).toFixed(2), (Math.sin(a) * len).toFixed(2)];
  });
  return (
    <g transform={pose(spec)}>
      {[0, 1, 2, 3, 4].map((i) => {
        const j = jitter[i] ?? 0.5;
        const angle = i * 72 + (j - 0.5) * 14;
        const scale = 0.88 + j * 0.22;
        return (
          <g key={i} transform={`rotate(${angle}) scale(${scale})`}>
            <path d={petal} fill={FILL[tone]} stroke="#7d4b4f" strokeWidth={0.8} strokeOpacity={0.6} />
            {/* second, slightly offset pencil line for the sketched feel */}
            <path
              d={petal}
              fill="none"
              stroke="#5b3a3c"
              strokeWidth={0.5}
              strokeOpacity={0.35}
              transform={`rotate(${(j - 0.5) * 9}) scale(1.04)`}
            />
          </g>
        );
      })}
      <circle r={r * 0.17} fill={isRed(tone) ? '#c9473a' : tone === 'white' ? '#f0a3b0' : '#d9707f'} />
      <path d={stamens.map(([ex, ey]) => `M0 0L${ex} ${ey}`).join('')} fill="none" stroke="#9b4a55" strokeWidth={0.6} strokeOpacity={0.8} />
      <path d={stamens.map(([ex, ey]) => `M${ex} ${ey}h.01`).join('')} fill="none" stroke="#6e3036" strokeWidth={1.8} strokeLinecap="round" />
    </g>
  );
}

export default memo(Blossom);
