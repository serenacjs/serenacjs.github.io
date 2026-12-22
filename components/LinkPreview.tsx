import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './LinkPreview.css';

interface LinkPreviewProps {
  label: string;
  href: string;
  /** Screenshot of the linked site, 16:9 */
  image: string;
  tabIndex?: number;
}

const CARD_WIDTH = 280;
const CARD_HEIGHT = 220; // approximate: only decides whether the card fits above the link
const GAP = 10;
const MARGIN = 12;

/** External link that shows a small card with a picture of the site on hover or keyboard focus. */
export default function LinkPreview({ label, href, image, tabIndex }: LinkPreviewProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [position, setPosition] = useState<React.CSSProperties | null>(null);

  const show = () => {
    if (!ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const left = Math.max(MARGIN, Math.min(r.left, window.innerWidth - CARD_WIDTH - MARGIN));
    setPosition(
      r.top > CARD_HEIGHT + GAP + MARGIN
        ? { left, bottom: window.innerHeight - r.top + GAP }
        : { left, top: r.bottom + GAP },
    );
  };
  const hide = () => setPosition(null);

  const visible = position !== null;
  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && hide();
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
      window.removeEventListener('keydown', onKey);
    };
  }, [visible]);

  return (
    <>
      <a
        ref={ref}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="link-preview"
        tabIndex={tabIndex}
        onPointerEnter={(e) => e.pointerType === 'mouse' && show()}
        onPointerLeave={hide}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && show()}
        onBlur={hide}
      >
        {label}
      </a>
      {/* rendered in <body> so the scrolling About me column can't clip it */}
      {position
        ? createPortal(
            <div className="link-preview-card" style={{ ...position, width: CARD_WIDTH }} aria-hidden="true">
              <img src={image} alt="" />
              <span className="link-preview-text">
                {label}
                <span className="link-preview-url">{new URL(href).hostname}</span>
              </span>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
