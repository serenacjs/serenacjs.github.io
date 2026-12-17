import type { KeyboardEvent, MouseEvent } from 'react';

export interface LanternProps {
  id: string;
  label: string;
  x: number; // anchor on the branch
  y: number;
  length: number; // string length
  size: number; // body width
  delay: number; // sway animation offset (s)
  onOpen: (id: string, origin: { x: number; y: number }) => void;
}

export default function Lantern({ id, label, x, y, length, size, delay, onOpen }: LanternProps) {
  const W = size;
  const H = size * 1.05;
  const capW = W * 0.5;
  const capTop = length;
  const bodyTop = capTop + 7;
  const cy = bodyTop + H / 2;
  const bodyBottom = bodyTop + H;
  const tasselTop = bodyBottom + 7;
  const labelW = label.length * 8.4 + 30;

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
        {/* warm glow, revealed on hover */}
        <circle className="lantern-glow" cx={0} cy={cy} r={W * 1.55} fill="url(#lanternGlow)" />

        {/* string */}
        <path
          d={`M0 0 C1.5 ${capTop * 0.3} -1.5 ${capTop * 0.7} 0 ${capTop}`}
          fill="none"
          stroke="#4a3527"
          strokeWidth={1.1}
          filter="url(#rough)"
        />
        <circle cx={0} cy={capTop - 3} r={3} fill="none" stroke="#3b2a20" strokeWidth={1.2} />

        {/* top cap */}
        <rect x={-capW / 2} y={capTop} width={capW} height={8} rx={2} fill="#3a2a21" />
        <line x1={-capW / 2 + 2} y1={capTop + 4} x2={capW / 2 - 2} y2={capTop + 4} stroke="#b88a4a" strokeWidth={0.8} />

        {/* body */}
        <ellipse cx={0} cy={cy} rx={W / 2} ry={H / 2} fill="url(#lanternBody)" />
        <ellipse className="lantern-lit" cx={0} cy={cy} rx={W / 2} ry={H / 2} fill="url(#lanternLit)" />
        <g fill="none" stroke="#7a1d16" strokeWidth={1} strokeOpacity={0.55} filter="url(#rough)">
          {[0.22, 0.48, 0.74].map((k) => (
            <ellipse key={k} cx={0} cy={cy} rx={(W / 2) * k} ry={H / 2 - 0.5} />
          ))}
          <ellipse cx={0} cy={cy} rx={W / 2} ry={H / 2} stroke="#4a1410" strokeOpacity={0.75} strokeWidth={1.2} />
          <ellipse cx={0.8} cy={cy + 0.6} rx={W / 2 + 0.8} ry={H / 2} stroke="#2e1a14" strokeOpacity={0.3} strokeWidth={0.7} />
          <path d={`M${-W * 0.44} ${cy - H * 0.26} Q0 ${cy - H * 0.32} ${W * 0.44} ${cy - H * 0.26}`} />
          <path d={`M${-W * 0.44} ${cy + H * 0.26} Q0 ${cy + H * 0.32} ${W * 0.44} ${cy + H * 0.26}`} />
        </g>

        {/* bottom cap + tassel */}
        <rect x={-capW / 2} y={bodyBottom - 1} width={capW} height={8} rx={2} fill="#3a2a21" />
        <circle cx={0} cy={tasselTop + 4} r={3.2} fill="#9e2a22" stroke="#4a1410" strokeWidth={0.8} />
        <g stroke="#8f241d" strokeWidth={1.1} strokeLinecap="round" filter="url(#rough)">
          {[-5, -3, -1, 1, 3, 5].map((dx) => (
            <path key={dx} d={`M${dx * 0.4} ${tasselTop + 7} Q${dx * 0.8} ${tasselTop + 24} ${dx * 1.1} ${tasselTop + 40 + Math.abs(dx)}`} fill="none" />
          ))}
          <line x1={-5} y1={tasselTop + 11} x2={5} y2={tasselTop + 11} stroke="#3a2a21" />
        </g>

        {/* invisible, generous hit area */}
        <rect x={-W / 2 - 8} y={capTop - 10} width={W + 16} height={tasselTop + 46 - capTop + 10} fill="transparent" />

        {/* label that floats up on hover */}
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
