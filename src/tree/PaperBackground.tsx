import { useMemo } from 'react';
import { mulberry32 } from './geometry';

/** Long, faint, jagged ink lines that read as creases in crumpled paper. */
function makeCreases() {
  const rng = mulberry32(4417);
  const lines: { d: string; o: number; w: number }[] = [];
  for (let i = 0; i < 9; i++) {
    let x = rng() * 1000;
    let y = rng() * 1000;
    let ang = rng() * Math.PI * 2;
    let d = `M${x.toFixed(0)} ${y.toFixed(0)}`;
    const segs = 5 + Math.floor(rng() * 6);
    for (let s = 0; s < segs; s++) {
      ang += (rng() - 0.5) * 0.7;
      const len = 30 + rng() * 70;
      x += Math.cos(ang) * len;
      y += Math.sin(ang) * len;
      d += ` L${x.toFixed(0)} ${y.toFixed(0)}`;
    }
    lines.push({ d, o: 0.05 + rng() * 0.07, w: 0.5 + rng() * 0.7 });
  }
  return lines;
}

export default function PaperBackground() {
  const creases = useMemo(makeCreases, []);
  return (
    <div className="paper" aria-hidden="true">
      <svg className="paper-layer paper-crumple" width="100%" height="100%">
        <filter id="paperCrumple" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="5" seed="4" result="n" />
          <feDiffuseLighting in="n" lightingColor="#ffffff" surfaceScale="3.6">
            <feDistantLight azimuth="225" elevation="68" />
          </feDiffuseLighting>
        </filter>
        <rect width="100%" height="100%" filter="url(#paperCrumple)" />
      </svg>
      <svg className="paper-layer paper-speckle" width="100%" height="100%">
        <filter id="paperSpeckle" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="1" seed="9" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.16  0 0 0 0 0.13  0 0 0 0 0.11  -24 0 0 0 7.7" />
        </filter>
        <rect width="100%" height="100%" filter="url(#paperSpeckle)" />
      </svg>
      <svg className="paper-layer" viewBox="0 0 1000 1000" preserveAspectRatio="none" width="100%" height="100%">
        <g fill="none" stroke="#1f1813" strokeLinecap="round" strokeLinejoin="round">
          {creases.map((c, i) => (
            <path key={i} d={c.d} strokeOpacity={c.o} strokeWidth={c.w} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      </svg>
    </div>
  );
}
