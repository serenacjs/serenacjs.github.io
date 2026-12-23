import { memo, useEffect, useRef, type RefObject } from 'react';

/* The girl reading at the foot of the tree, animated from drawings that line up exactly:
   only her head, far arm and pages differ, so swapping them reads as movement.
   She reads most of the time; now and then she turns a page, and now and then she looks up. */

// head-1 to head-6 raise her head step by step: head-2 is halfway, head-6 is looking up
const FRAMES = ['reading', 'page-1', 'page-2', 'head-1', 'head-2', 'head-3', 'head-4', 'head-5', 'head-6'] as const;
type Frame = (typeof FRAMES)[number];
const src = (f: Frame) => `/images/reading-girl/${f}.webp`;

const ASPECT = 920 / 832; // width / height of the drawings, which are cropped close around her
const BACK = 0.055; // where her back is, as a fraction of the width (her hair falls a little behind it)

const between = (a: number, b: number) => a + Math.random() * (b - a);

// how often she does each, in ms from one to the next: a page about every 30s, a look up about every 45s
const nextPage = () => between(24000, 36000);
const nextLook = () => between(38000, 52000);
const MIN_READING = 5000; // she always reads at least this long between two actions

/** One move: change to this frame over `fade` ms, then stay on it for `hold` ms. */
type Step = [frame: Frame, fade: number, hold: number];

const turnPage = (): Step[] => [['page-1', 200, 220], ['page-2', 200, 260], ['reading', 200, 0]];

// her head glides through its steps without stopping, a little slower at either end:
// 0.6s on the way up and 0.6s on the way down
const lookUp = (): Step[] => [
  ['head-1', 115, 0], ['head-2', 100, 0], ['head-3', 80, 0], ['head-4', 80, 0], ['head-5', 100, 0],
  ['head-6', 125, between(3000, 4600)],
  ['head-5', 115, 0], ['head-4', 100, 0], ['head-3', 80, 0], ['head-2', 80, 0], ['head-1', 100, 0],
  ['reading', 125, 0],
];

function useReading(group: RefObject<SVGGElement | null>) {
  useEffect(() => {
    const images = Array.from(group.current?.children ?? []);
    const setOpacity = (f: Frame, o: number) => images[FRAMES.indexOf(f)]?.setAttribute('opacity', String(o));
    FRAMES.forEach((f) => setOpacity(f, f === 'reading' ? 1 : 0));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let timer = 0;
    let raf = 0;
    let stopped = false;
    let shown: Frame = 'reading';
    let pageAt = 0; // when each is next due
    let lookAt = 0;

    const rest = () => {
      const due = Math.min(pageAt, lookAt) - performance.now();
      timer = window.setTimeout(next, Math.max(MIN_READING, due));
    };

    /** `start` and `now` are given when a step follows straight on from another: it counts from when
     *  that one was due to end, so late screen updates don't add up and slow her down. */
    const play = (steps: Step[], start = 0, now = 0) => {
      if (!steps.length) return rest();
      const [[to, fade, hold], ...later] = steps;
      const from = shown;
      // Both drawings follow one clock: the new one fades in over the old one, which starts to
      // leave only once the new one is solid. One of them is always at full strength, however
      // late a screen update comes, so she can never turn see-through.
      const tick = (time: number) => {
        start ||= time;
        const k = Math.min(1, (time - start) / fade);
        setOpacity(to, Math.min(1, k * 2));
        setOpacity(from, Math.min(1, 2 - k * 2));
        if (k < 1) {
          raf = requestAnimationFrame(tick);
          return;
        }
        shown = to;
        if (hold) timer = window.setTimeout(() => play(later), hold);
        else play(later, start + fade, time);
      };
      if (start) tick(now);
      else raf = requestAnimationFrame(tick);
    };

    const next = () => {
      const now = performance.now();
      if (lookAt <= pageAt) {
        lookAt = now + nextLook();
        play(lookUp());
      } else {
        pageAt = now + nextPage();
        play(turnPage());
      }
    };

    // wait until every drawing is ready to paint, so none of them blinks in empty the first time
    Promise.all(FRAMES.map((f) => {
      const img = new Image();
      img.src = src(f);
      return img.decode();
    })).then(() => {
      if (stopped) return;
      // the first of each comes sooner, so a short visit sees them too
      pageAt = performance.now() + between(8000, 12000);
      lookAt = performance.now() + between(20000, 26000);
      rest();
    }, () => { /* a drawing failed to load: she just keeps reading */ });

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [group]);
}

interface ReadingGirlProps {
  x: number; // where her back rests
  ground: number;
  height: number;
}

function ReadingGirl({ x, ground, height }: ReadingGirlProps) {
  const group = useRef<SVGGElement>(null);
  useReading(group);
  const width = height * ASPECT;
  return (
    <g ref={group} transform={`translate(${x - width * BACK} ${ground - height})`}>
      {FRAMES.map((f) => (
        // useReading takes over the opacity from here
        <image key={f} href={src(f)} width={width} height={height} opacity={f === 'reading' ? 1 : 0} />
      ))}
    </g>
  );
}

export default memo(ReadingGirl);
