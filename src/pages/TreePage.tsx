import { useCallback, useEffect, useRef, useState } from 'react';
import PaperBackground from '../tree/PaperBackground';
import TreeScene, { Blooms, Wood } from '../tree/TreeScene';
import GroundScene from '../tree/GroundScene';
import { useGround } from '../tree/useGround';
import IntroPanel from '../tree/IntroPanel';
import DetailPanel from '../tree/DetailPanel';
import { ExperienceContent, GalleryContent, ScholarLink } from '../tree/PanelContent';
import { lanternById, type LanternId } from '../tree/sections';
import '../tree/tree.css';

const PETALS = [
  { left: '8%', delay: '0s', dur: '19s', size: 9 },
  { left: '22%', delay: '-7s', dur: '23s', size: 7 },
  { left: '35%', delay: '-13s', dur: '21s', size: 10 },
  { left: '48%', delay: '-3s', dur: '26s', size: 8 },
  { left: '15%', delay: '-17s', dur: '24s', size: 6 },
];

// lantern tags stay hidden until About me has been opened; kept in memory only, so a reload resets it
let aboutSeenThisLoad = false;

// how long the greeting stays up before About me opens on its own
const AUTO_OPEN_MS = 3000;
// the automatic opening is slower than a clicked one; long enough to cover its last transition
const SLOW_OPEN_MS = 3600;

export default function TreePage() {
  const [aboutOpen, setAboutOpen] = useState(false);
  const [slowOpen, setSlowOpen] = useState(false);
  const [aboutSeen, setAboutSeen] = useState(aboutSeenThisLoad);
  const [active, setActive] = useState<{ id: LanternId; origin: { x: number; y: number } } | null>(null);

  const open = useCallback((id: LanternId, origin: { x: number; y: number }) => setActive({ id, origin }), []);
  const toggleAbout = useCallback((next: boolean) => {
    setAboutOpen(next);
    setSlowOpen(false);
    if (!next) return;
    aboutSeenThisLoad = true;
    setAboutSeen(true);
  }, []);

  // open About me by itself, once per page load; waits while a lantern's panel is open
  const panelOpen = active !== null;
  useEffect(() => {
    if (aboutSeen || panelOpen) return;
    const timer = window.setTimeout(() => {
      toggleAbout(true);
      setSlowOpen(true);
    }, AUTO_OPEN_MS);
    return () => window.clearTimeout(timer);
  }, [aboutSeen, panelOpen, toggleAbout]);

  // back to normal speed once it has settled, so hovers and "back" stay quick
  useEffect(() => {
    if (!slowOpen) return;
    const timer = window.setTimeout(() => setSlowOpen(false), SLOW_OPEN_MS);
    return () => window.clearTimeout(timer);
  }, [slowOpen]);

  const stage = useRef<HTMLDivElement>(null);
  const ground = useGround(stage);
  const def = active ? lanternById(active.id) : null;

  return (
    <div className={`tree-page ${aboutSeen ? 'show-tags' : ''} ${slowOpen ? 'slow-open' : ''}`}>
      <PaperBackground />

      <div className="tree-stage" ref={stage}>
        <Wood ground={ground.ground} shift={ground.shift} />
        <GroundScene {...ground} />
        <Blooms />
        <TreeScene onOpen={open} />
        <div className="petals" aria-hidden="true">
          {PETALS.map((pt, i) => (
            <span
              key={i}
              className="petal"
              style={{ left: pt.left, animationDelay: pt.delay, animationDuration: pt.dur, width: pt.size, height: pt.size * 0.8 }}
            />
          ))}
        </div>
      </div>

      <IntroPanel open={aboutOpen} slow={slowOpen} onToggle={toggleAbout} />

      <p className={`last-updated ${active ? 'panel-open' : ''}`}>Last updated: December 2026</p>

      {active && def ? (
        <DetailPanel title={def.title} seal={def.seal} origin={active.origin} onClose={() => setActive(null)}
          headerAction={def.id === 'research' ? <ScholarLink /> : undefined}
        >
          {def.id === 'gallery' ? <GalleryContent /> : <ExperienceContent category={def.category!} />}
        </DetailPanel>
      ) : null}
    </div>
  );
}
