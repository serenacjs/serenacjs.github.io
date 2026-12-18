import { memo } from 'react';

export interface BlossomSpec {
  x: number;
  y: number;
  r: number;
  rot: number;
  tone: 'pink' | 'white' | 'blush' | 'lightRed' | 'paleRed'; // the red tones are for blossoms painted on the lanterns
  kind: 'bloom' | 'bud';
  jitter: number[]; // per-petal random values in [0, 1)
}

const FILL = {
  pink: '#f2b6c1',
  blush: '#f8d3d9',
  white: '#fffaf4',
  lightRed: '#f4a59c',
  paleRed: '#f8c3bb',
} as const;

const isRed = (tone: BlossomSpec['tone']) => tone === 'lightRed' || tone === 'paleRed';

/** One cherry-blossom petal pointing along +x, with the little notch at its tip. */
function petalPath(r: number) {
  const a = (n: number) => (n * r).toFixed(1);
  return [
    'M0 0',
    `C${a(0.3)} ${a(-0.46)} ${a(0.8)} ${a(-0.52)} ${a(0.98)} ${a(-0.16)}`,
    `L${a(0.84)} 0`,
    `L${a(0.98)} ${a(0.16)}`,
    `C${a(0.8)} ${a(0.52)} ${a(0.3)} ${a(0.46)} 0 0Z`,
  ].join(' ');
}

function Blossom({ x, y, r, rot, tone, kind, jitter }: BlossomSpec) {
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
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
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
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i * 45 + jitter[0] * 30) * (Math.PI / 180);
        const len = r * (0.34 + ((jitter[(i % 5)] ?? 0.5) * 0.12));
        const ex = Math.cos(a) * len;
        const ey = Math.sin(a) * len;
        return (
          <g key={i}>
            <line x1={0} y1={0} x2={ex} y2={ey} stroke="#9b4a55" strokeWidth={0.6} strokeOpacity={0.8} />
            <circle cx={ex} cy={ey} r={0.9} fill="#6e3036" />
          </g>
        );
      })}
    </g>
  );
}

export default memo(Blossom);
