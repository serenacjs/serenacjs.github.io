export type LanternId = 'gallery' | 'research' | 'internships' | 'leadership';

export interface LanternDef {
  id: LanternId;
  label: string; // shown on hover
  title: string; // panel heading
  seal: string; // small red seal next to the heading
  category?: string; // matching category in data/experience_detail.json
  branch: 'A' | 'B' | 'C' | 'D';
  t: number; // where on that branch the string is tied (0..1)
  length: number; // string length
  size: number; // lantern width
  delay: number; // sway offset
}

/** Left-to-right order on the branch. Gallery is the small one at the far left edge. */
export const LANTERNS: LanternDef[] = [
  { id: 'gallery', label: 'gallery', title: 'Gallery', seal: '相簿', branch: 'A', t: 0.15, length: 330, size: 62, delay: -1.2 },
  { id: 'research', label: 'research', title: 'Research', seal: '研究', category: 'RESEARCH', branch: 'C', t: 0.38, length: 245, size: 90, delay: -0.3 },
  { id: 'internships', label: 'internships', title: 'Internships', seal: '實習', category: 'INTERNSHIP', branch: 'A', t: 0.66, length: 120, size: 76, delay: -2.1 },
  { id: 'leadership', label: 'leadership', title: 'Leadership', seal: '領導', category: 'STUDENT ORGANIZATION', branch: 'A', t: 0.9, length: 285, size: 80, delay: -0.9 },
];

export const lanternById = (id: LanternId) => LANTERNS.find((l) => l.id === id)!;
