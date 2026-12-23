import type { LanternDecor } from './Lantern';

export type LanternId = 'gallery' | 'research' | 'internships' | 'leadership';

export interface LanternDef {
  id: LanternId;
  label: string; // shown on hover
  title: string; // panel heading
  seal: string; // small red seal next to the heading
  category?: string; // matching category in data/experience_detail.json
  x: number; // where it hangs; the string is tied to the lowest sturdy branch above
  hangTo: number; // y (drawing units) where the string ends, so lanterns keep their height whatever the branch does
  size: number; // lantern width
  delay: number; // sway offset
  decor?: LanternDecor; // what's painted on the lantern's paper
  glyph?: string; // character brushed on it when decor is 'calligraphy'
}

/** Left-to-right order on the branch. Gallery is the small one at the far left edge;
 *  involvement hangs furthest out, on a longer string. */
export const LANTERNS: LanternDef[] = [
  { id: 'gallery', label: 'gallery', title: 'Gallery', seal: '相簿', x: 135, hangTo: 425, size: 57, delay: -1.2, decor: 'plain' },
  { id: 'research', label: 'research', title: 'Research', seal: '研究', category: 'RESEARCH', x: 283, hangTo: 530, size: 83, delay: -0.3, decor: 'plain' },
  { id: 'internships', label: 'internships', title: 'Internships', seal: '實習', category: 'INTERNSHIP', x: 430, hangTo: 350, size: 70, delay: -2.1, decor: 'plain' },
  { id: 'leadership', label: 'involvement', title: 'Involvement', seal: '活動', category: 'STUDENT ORGANIZATION', x: 548, hangTo: 465, size: 74, delay: -0.9, decor: 'plain' },
];

export const lanternById = (id: LanternId) => LANTERNS.find((l) => l.id === id)!;
