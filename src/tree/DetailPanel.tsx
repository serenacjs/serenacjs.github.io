import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface DetailPanelProps {
  title: string;
  seal: string;
  origin: { x: number; y: number };
  onClose: () => void;
  /** optional element at the right end of the title row */
  headerAction?: ReactNode;
  children: ReactNode;
}

/**
 * Full-screen sheet inset from the window edges. It grows out of the lantern that was clicked,
 * and closes with the X, the Esc key, or a click on the paper around it.
 */
export default function DetailPanel({ title, seal, origin, onClose, headerAction, children }: DetailPanelProps) {
  const [phase, setPhase] = useState<'enter' | 'open' | 'exit'>('enter');
  const closeBtn = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  const requestClose = () => {
    setPhase('exit');
    window.setTimeout(onClose, 320);
  };

  useEffect(() => {
    const raf = requestAnimationFrame(() => setPhase('open'));
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // transform-origin relative to the sheet, so it appears to unfold from the lantern
  const [originStyle, setOriginStyle] = useState<string>('50% 50%');
  useEffect(() => {
    const r = sheet.current?.getBoundingClientRect();
    if (r) setOriginStyle(`${origin.x - r.left}px ${origin.y - r.top}px`);
  }, [origin]);

  return (
    <div className={`panel-backdrop phase-${phase}`} onClick={requestClose}>
      <div
        ref={sheet}
        className="panel-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ transformOrigin: originStyle }}
        onClick={(e) => e.stopPropagation()}
      >
        <svg className="panel-border" preserveAspectRatio="none" aria-hidden="true">
          <rect x="0" y="0" width="100%" height="100%" rx="4" />
        </svg>
        <button ref={closeBtn} type="button" className="panel-close" onClick={requestClose} aria-label="Close">
          <X size={20} strokeWidth={1.4} />
        </button>
        <div className="panel-scroll">
          <header className="panel-header">
            <h2 className="panel-title">{title}</h2>
            <span className="panel-seal" aria-hidden="true">
              {seal}
            </span>
            {headerAction ? <div className="panel-header-action">{headerAction}</div> : null}
          </header>
          {children}
        </div>
      </div>
    </div>
  );
}
