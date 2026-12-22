import type { KeyboardEvent, MouseEvent } from 'react';
import Blossom from './Blossom';

/** What is painted on the lantern's paper. */
export type LanternDecor = 'plain' | 'calligraphy' | 'blossom';

export interface LanternProps {
  id: string;
  label: string;
  x: number; // anchor on the branch
  y: number;
  length: number; // string length
  size: number; // body width
  delay: number; // sway animation offset (s)
  decor?: LanternDecor;
  glyph?: string; // character brushed on the front when decor is 'calligraphy'
  onOpen: (id: string, origin: { x: number; y: number }) => void;
}

const f = (n: number) => n.toFixed(1);

/**
 * A round Chinese paper lantern (圓燈籠): a bamboo-ribbed red paper globe whose ends tuck
 * under black lacquer caps with gold rims, hung from a cord, with a knot, bead and tassel
 * below. Drawn as a solid body plus pencil outlines, the same way as the blossoms.
 */
export default function Lantern({ id, label, x, y, length, size, delay, decor = 'plain', glyph, onOpen }: LanternProps) {
  const W = size;
  const H = size * 1.05;
  const R0 = W / 2;
  const capW = W * 0.46;
  const capH = Math.max(6, W * 0.095);
  const neck = capW * 0.4; // half-width where the paper meets the caps
  const capTop = length;
  const bodyTop = capTop + capH - 1.5;
  const cy = bodyTop + H / 2;
  const bodyBottom = bodyTop + H;
  const botCapBottom = bodyBottom + capH - 1.5;
  const labelW = label.length * 8.4 + 20;

  // body profile: half-width at u in [-1, 1] (top to bottom). A superellipse, so the paper
  // stays full through the middle and rolls in flat under each cap like a real globe lantern.
  const radius = (u: number) => neck + (R0 - neck) * Math.pow(1 - Math.pow(Math.min(1, Math.abs(u)), 2.05), 1 / 2.05);
  const yAt = (u: number) => cy + (u * H) / 2;
  const N = 40;
  const us = Array.from({ length: N + 1 }, (_, i) => -1 + (2 * i) / N);
  const meridian = (s: number) => us.map((u, i) => `${i ? 'L' : 'M'}${f(radius(u) * s)} ${f(yAt(u))}`).join(' ');
  const body = [
    us.map((u, i) => `${i ? 'L' : 'M'}${f(radius(u))} ${f(yAt(u))}`).join(' '),
    ...[...us].reverse().map((u) => `L${f(-radius(u))} ${f(yAt(u))}`),
    'Z',
  ].join(' ');
  // bamboo ribs: meridians seen on a turning globe, so they crowd together toward the edges
  const ribs = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((k) => Math.sin((k * Math.PI) / 12));

  // knot, bead and tassel hang below the bottom cap
  const knotY = botCapBottom + 9;
  const ks = Math.max(4, W * 0.07);
  const beadY = knotY + ks + 5;
  const bandY = beadY + 4;
  const tasselLen = Math.max(28, W * 0.5);
  const tasselEnd = bandY + 4 + tasselLen;

  const clipId = `lantern-clip-${id}`;

  const open = (el: Element) => {
    const r = el.getBoundingClientRect();
    onOpen(id, { x: r.left + r.width / 2, y: r.top + r.height * 0.7 });
  };
  const onClick = (e: MouseEvent<SVGGElement>) => open(e.currentTarget);
  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open(e.currentTarget);
    }
  };

  // lacquer cap: a short, slightly flared drum with a gold rim where it holds the paper
  const cap = (top: number, flip: boolean) => {
    const wide = capW / 2;
    const narrow = wide * 0.78;
    const [t, b] = flip ? [wide, narrow] : [narrow, wide];
    const d = `M${f(-t)} ${f(top)} L${f(t)} ${f(top)} Q${f(b + 0.6)} ${f(top + capH / 2)} ${f(b)} ${f(top + capH)} L${f(-b)} ${f(top + capH)} Q${f(-b - 0.6)} ${f(top + capH / 2)} ${f(-t)} ${f(top)}Z`;
    const rimY = flip ? top + 1.2 : top + capH - 1.2;
    return (
      <g>
        <path d={d} fill="url(#lanternCap)" stroke="#1d130e" strokeWidth={0.9} filter="url(#rough)" />
        <line x1={f(-wide + 0.8)} y1={f(rimY)} x2={f(wide - 0.8)} y2={f(rimY)} stroke="#c9a25a" strokeWidth={1.3} strokeLinecap="round" />
        <line x1={f(-wide * 0.6)} y1={f(top + capH / 2)} x2={f(wide * 0.6)} y2={f(top + capH / 2)} stroke="#d9b877" strokeWidth={0.5} strokeOpacity={0.5} />
      </g>
    );
  };

  return (
    <g transform={`translate(${x} ${y})`}>
      <g
        className="lantern"
        role="button"
        tabIndex={0}
        aria-label={`Open ${label}`}
        onClick={onClick}
        onKeyDown={onKeyDown}
        style={{ animationDelay: `${delay}s` }}
      >
        <defs>
          <clipPath id={clipId}>
            <path d={body} />
          </clipPath>
        </defs>

        {/* warm glow, revealed on hover */}
        <circle className="lantern-glow" cx={0} cy={cy} r={W * 1.55} fill="url(#lanternGlow)" />

        {/* string, with a little red cord loop tied to the cap */}
        <path
          d={`M0 0 C1.5 ${capTop * 0.3} -1.5 ${capTop * 0.7} 0 ${capTop - 6}`}
          fill="none"
          stroke="#4a3527"
          strokeWidth={1.1}
          filter="url(#rough)"
        />
        <path
          d={`M0 ${capTop - 7} C-4 ${capTop - 5} -3.5 ${capTop + 0.5} -1.5 ${capTop + 0.5} M0 ${capTop - 7} C4 ${capTop - 5} 3.5 ${capTop + 0.5} 1.5 ${capTop + 0.5}`}
          fill="none"
          stroke="#8f241d"
          strokeWidth={1.2}
        />
        <circle cx={0} cy={capTop - 7} r={1.7} fill="#c9a25a" stroke="#6b5025" strokeWidth={0.5} />

        {/* paper body */}
        <path d={body} fill="url(#lanternBody)" />
        <g clipPath={`url(#${clipId})`}>
          {/* watercolor wash: darker turning edges and shadow under the caps, laid on with grain */}
          <g filter="url(#petalTex)">
            <rect x={-R0} y={bodyTop} width={W} height={H} fill="url(#lanternSides)" />
            <rect x={-R0} y={bodyTop} width={W} height={H} fill="url(#lanternEnds)" />
          </g>
          {/* soft sheen down the lit side of the paper */}
          <path d={meridian(-0.42)} stroke="#f2a08a" strokeWidth={W * 0.08} strokeOpacity={0.22} fill="none" strokeLinecap="round" />
        </g>
        <path className="lantern-lit" d={body} fill="url(#lanternLit)" />

        {/* bamboo ribs show through the paper */}
        <g clipPath={`url(#${clipId})`} fill="none" filter="url(#rough)">
          {ribs.map((s) => (
            <path key={s} d={meridian(s)} stroke="#6e1812" strokeWidth={0.8} strokeOpacity={0.22 + 0.25 * (1 - Math.abs(s))} />
          ))}
        </g>

        {/* what's painted on the paper */}
        {decor !== 'plain' && (
          <g clipPath={`url(#${clipId})`}>
            {decor === 'calligraphy' && glyph && (
              <text
                className="lantern-glyph"
                x={0}
                y={cy + W * 0.02}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={W * 0.44}
                filter="url(#rough)"
              >
                {glyph}
              </text>
            )}
            {decor === 'blossom' && <PaintedSprig W={W} cy={cy} H={H} flip={id.length % 2 === 0} />}
          </g>
        )}

        {/* pencil outline, doubled and slightly offset like the blossoms */}
        <g fill="none" filter="url(#rough)">
          <path d={body} stroke="#4a1410" strokeOpacity={0.8} strokeWidth={1.2} />
          <path d={body} stroke="#2e1a14" strokeOpacity={0.3} strokeWidth={0.7} transform="translate(0.9 0.7)" />
        </g>

        {cap(capTop, false)}
        {cap(bodyBottom - 1.5, true)}

        {/* knot (盤長結), bead and tassel */}
        <g filter="url(#rough)">
          <line x1={0} y1={botCapBottom} x2={0} y2={knotY - ks} stroke="#8f241d" strokeWidth={1.3} />
          <circle cx={-ks * 1.05} cy={knotY} r={ks * 0.42} fill="none" stroke="#9e2a22" strokeWidth={1.1} />
          <circle cx={ks * 1.05} cy={knotY} r={ks * 0.42} fill="none" stroke="#9e2a22" strokeWidth={1.1} />
          <path
            d={`M0 ${f(knotY - ks)} L${f(ks)} ${f(knotY)} L0 ${f(knotY + ks)} L${f(-ks)} ${f(knotY)}Z`}
            fill="#a3261d"
            stroke="#5a1610"
            strokeWidth={0.8}
          />
          <path
            d={`M${f(-ks / 2)} ${f(knotY - ks / 2)} L${f(ks / 2)} ${f(knotY + ks / 2)} M${f(ks / 2)} ${f(knotY - ks / 2)} L${f(-ks / 2)} ${f(knotY + ks / 2)}`}
            stroke="#5a1610"
            strokeWidth={0.6}
            strokeOpacity={0.7}
          />
          <line x1={0} y1={knotY + ks} x2={0} y2={beadY} stroke="#8f241d" strokeWidth={1.2} />
          <circle cx={0} cy={beadY} r={2.4} fill="#c9a25a" stroke="#6b5025" strokeWidth={0.6} />
          <g strokeLinecap="round" fill="none">
            {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((k) => (
              <path
                key={k}
                d={`M${f(k * 0.45)} ${f(bandY + 2)} Q${f(k * 0.7)} ${f(bandY + tasselLen * 0.55)} ${f(k * 0.95 + (k % 2) * 0.4)} ${f(tasselEnd - Math.abs(k) * 0.6)}`}
                stroke={k === -2 || k === 3 ? '#c9a25a' : '#9e2a22'}
                strokeWidth={1}
              />
            ))}
          </g>
          <rect x={-3.2} y={bandY} width={6.4} height={3.6} rx={1} fill="#c9a25a" stroke="#6b5025" strokeWidth={0.6} />
        </g>

        {/* invisible, generous hit area */}
        <rect x={-W / 2 - 8} y={capTop - 10} width={W + 16} height={tasselEnd + 6 - capTop + 10} fill="transparent" />

        {/* label: visibility is controlled by .show-tags and hover in tree.css */}
        <g className="lantern-label" transform={`translate(0 ${capTop - 22})`}>
          <g className="lantern-label-inner">
            <rect x={-labelW / 2} y={-13} width={labelW} height={26} rx={13} fill="#fbf6ea" stroke="#3a2a21" strokeWidth={1} filter="url(#rough)" />
            <text x={0} y={5} textAnchor="middle" className="lantern-label-text">
              {label}
            </text>
          </g>
        </g>
      </g>
    </g>
  );
}

/** A little cherry-blossom branch brushed across the lower front of the paper, Gifu-lantern style. */
function PaintedSprig({ W, H, cy, flip }: { W: number; H: number; cy: number; flip?: boolean }) {
  const r = W * 0.11;
  const twig = `M${f(-W * 0.55)} ${f(cy + H * 0.3)} C${f(-W * 0.28)} ${f(cy + H * 0.22)} ${f(-W * 0.05)} ${f(cy + H * 0.12)} ${f(W * 0.22)} ${f(cy - H * 0.12)}`;
  const side = `M${f(-W * 0.18)} ${f(cy + H * 0.19)} Q${f(-W * 0.16)} ${f(cy + H * 0.02)} ${f(-W * 0.24)} ${f(cy - H * 0.08)}`;
  // mirrored on every other lantern, so the row doesn't look stamped
  return (
    <g transform={flip ? 'scale(-1 1)' : undefined}>
      <g fill="none" stroke="#3b2418" strokeLinecap="round" strokeOpacity={0.85} filter="url(#rough)">
        <path d={twig} strokeWidth={W * 0.03} />
        <path d={side} strokeWidth={W * 0.018} />
      </g>
      <g filter="url(#petalTex)">
        <Blossom x={W * 0.2} y={cy - H * 0.13} r={r} rot={12} tone="paleRed" kind="bloom" jitter={[0.3, 0.7, 0.5, 0.2, 0.8]} />
        <Blossom x={-W * 0.04} y={cy + H * 0.1} r={r * 0.85} rot={-30} tone="lightRed" kind="bloom" jitter={[0.6, 0.4, 0.9, 0.1, 0.5]} />
        <Blossom x={-W * 0.24} y={cy - H * 0.09} r={r * 0.55} rot={-110} tone="paleRed" kind="bud" jitter={[0.5]} />
        <Blossom x={W * 0.3} y={cy - H * 0.2} r={r * 0.5} rot={-60} tone="lightRed" kind="bud" jitter={[0.5]} />
      </g>
    </g>
  );
}
