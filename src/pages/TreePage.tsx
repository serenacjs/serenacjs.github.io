import { useCallback, useState } from 'react';
import PaperBackground from '../tree/PaperBackground';
import TreeScene from '../tree/TreeScene';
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

export default function TreePage() {
  const [aboutOpen, setAboutOpen] = useState(false);
  const [active, setActive] = useState<{ id: LanternId; origin: { x: number; y: number } } | null>(null);

  const open = useCallback((id: LanternId, origin: { x: number; y: number }) => setActive({ id, origin }), []);
  const def = active ? lanternById(active.id) : null;

  return (
    <div className="tree-page">
      <PaperBackground />

      <div className="tree-stage">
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

      <IntroPanel open={aboutOpen} onToggle={setAboutOpen} />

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
