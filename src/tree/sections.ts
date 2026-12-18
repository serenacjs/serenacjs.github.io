import type { LanternDecor } from './Lantern';

export type LanternId = 'gallery' | 'research' | 'internships' | 'leadership';

export interface LanternDef {
  id: LanternId;
  label: string; // shown on hover
  title: string; // panel heading
  seal: string; // small red seal next to the heading
  category?: string; // matching category in data/experience_detail.json
  branch: 'A' | 'B' | 'C' | 'D'; // id of the branch in TreeScene's SPECS
  t: number; // where along that branch the string is tied (0..1 of its length)
  hangTo: number; // y (drawing units) where the string ends, so lanterns keep their height whatever the branch does
  size: number; // lantern width
  delay: number; // sway offset
  decor?: LanternDecor; // what's painted on the lantern's paper
  glyph?: string; // character brushed on it when decor is 'calligraphy'
}

/** Left-to-right order on the branch. Gallery is the small one at the far left edge;
 *  involvement hangs from the long upper branch B on a longer string. */
export const LANTERNS: LanternDef[] = [
  { id: 'gallery', label: 'gallery', title: 'Gallery', seal: '相簿', branch: 'A', t: 0.15, hangTo: 520, size: 62, delay: -1.2, decor: 'plain' },
  { id: 'research', label: 'research', title: 'Research', seal: '研究', category: 'RESEARCH', branch: 'C', t: 0.4, hangTo: 570, size: 90, delay: -0.3, decor: 'plain' },
  { id: 'internships', label: 'internships', title: 'Internships', seal: '實習', category: 'INTERNSHIP', branch: 'D', t: 0.5, hangTo: 385, size: 76, delay: -2.1, decor: 'plain' },
  { id: 'leadership', label: 'involvement', title: 'Involvement', seal: '活動', category: 'STUDENT ORGANIZATION', branch: 'B', t: 0.8, hangTo: 490, size: 80, delay: -0.9, decor: 'plain' },
];

export const lanternById = (id: LanternId) => LANTERNS.find((l) => l.id === id)!;
