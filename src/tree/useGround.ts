import { useLayoutEffect, useState, type RefObject } from 'react';

export const SCENE_W = 820; // drawing units shared by the tree and the ground
export const SCENE_H = 760;
const SHIFT = 40; // how far out from the trunk she sits; the same at every window size

/** Where the ground is, for the current size of the stage. */
export function useGround(stage: RefObject<HTMLElement | null>) {
  // stage height in drawing units: the tree fits by width or height, whichever is tighter,
  // so on tall windows there is extra room below the branch
  const [height, setHeight] = useState(SCENE_H);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      const { width: w, height: h } = el.getBoundingClientRect();
      if (w && h) setHeight(Math.round(h / Math.min(w / SCENE_W, h / SCENE_H)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [stage]);

  return { height, ground: height - 14, shift: SHIFT };
}

export type Ground = ReturnType<typeof useGround>;
