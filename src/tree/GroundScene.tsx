import Blossom from './Blossom';
import Grass from './Grass';
import ReadingGirl from './ReadingGirl';
import { SCENE_W, type Ground } from './useGround';

const STRIP = 290; // length the petals and flowers below are laid out for; stretched to fit GRASS_END

const FALLEN = [
  { x: 262, dy: 2, r: 7, rot: 20, tone: 'pink' as const },
  { x: 24, dy: 3, r: 8, rot: 70, tone: 'blush' as const },
];
const PETALS = [[108, 5, 20], [168, 7, -30], [218, 6, 50], [242, 8, 10], [280, 4, -15]];

const GRASS_END = 256; // where the grass runs out
const FIT = GRASS_END / STRIP;
const GIRL_H = 180; // her height; the same at every window size, like the tree and lanterns
const GIRL_X = 58; // the trunk's right edge, behind her back

/** Lower left corner: the ground at the foot of the tree, and the girl reading there. Decorative only. */
export default function GroundScene({ height, ground }: Ground) {
  const frame = { viewBox: `0 0 ${SCENE_W} ${height}`, preserveAspectRatio: 'xMinYMax meet', 'aria-hidden': true };

  return (
    // three layers: only the girl's redraws while she moves
    <>
      <svg className="ground-svg still-layer" {...frame}>
        <defs>
          <radialGradient id="groundWash">
            <stop offset="0" stopColor="#5d5a3c" stopOpacity="0.42" />
            <stop offset="0.55" stopColor="#7d7a55" stopOpacity="0.2" />
            <stop offset="1" stopColor="#8a8763" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="girlShadow">
            <stop offset="0" stopColor="#33241b" stopOpacity="0.5" />
            <stop offset="0.6" stopColor="#33241b" stopOpacity="0.22" />
            <stop offset="1" stopColor="#33241b" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx={GRASS_END * 0.4} cy={ground + 4} rx={GRASS_END * 0.68} ry={22} fill="url(#groundWash)" />
        <Grass ground={ground} layer="back" />

        {/* shadows where she sits and where her shoes rest */}
        <ellipse cx={GIRL_X + GIRL_H * 0.33} cy={ground + 7} rx={GIRL_H * 0.42} ry={GIRL_H * 0.045} fill="url(#girlShadow)" />
        <ellipse cx={GIRL_X + GIRL_H * 0.9} cy={ground + 9} rx={GIRL_H * 0.2} ry={GIRL_H * 0.03} fill="url(#girlShadow)" />
      </svg>

      <svg className="ground-svg" {...frame}>
        <ReadingGirl x={GIRL_X} ground={ground + 9} height={GIRL_H} />
      </svg>

      <svg className="ground-svg still-layer" {...frame}>
        <Grass ground={ground} layer="front" />
        {PETALS.map(([x, dy, rot], i) => (
          <path key={i} d="M0 0 C1.5 -3 6 -3 8 -0.8 L7 0 L8 0.8 C6 2.6 1.5 2.4 0 0Z" transform={`translate(${x * FIT} ${ground + dy}) rotate(${rot})`}
            fill={i % 2 ? '#f8d3d9' : '#f2b6c1'} stroke="#7d4b4f" strokeWidth={0.6} strokeOpacity={0.6} />
        ))}
        {FALLEN.map(({ x, dy, r, rot, tone }, i) => (
          <g key={i} transform={`translate(0 ${ground + dy}) scale(1 0.7)`}>
            <Blossom x={x * FIT} y={0} r={r} rot={rot} tone={tone} kind="bloom" jitter={[0.3, 0.7, 0.5, 0.2, 0.8]} />
          </g>
        ))}
      </svg>
    </>
  );
}
