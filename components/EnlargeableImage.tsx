import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import './EnlargeableImage.css';

interface EnlargeableImageProps {
  src: string;
  alt: string;
  /** Shown under the enlarged picture */
  caption?: string;
  className?: string;
  imgClassName?: string;
  tabIndex?: number;
}

/** Image that opens full size over the page when clicked. Closes with a click anywhere, the X, or Esc. */
export default function EnlargeableImage({ src, alt, caption, className = '', imgClassName, tabIndex }: EnlargeableImageProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={`enlargeable ${className}`}
        onClick={() => setOpen(true)}
        aria-label={`Enlarge image: ${alt}`}
        aria-haspopup="dialog"
        tabIndex={tabIndex}
      >
        <img src={src} alt={alt} className={imgClassName} loading="lazy" />
      </button>
      {open ? createPortal(<Lightbox src={src} alt={alt} caption={caption} onClose={() => setOpen(false)} />, document.body) : null}
    </>
  );
}

function Lightbox({ src, alt, caption, onClose }: { src: string; alt: string; caption?: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // close() hands focus back to the thumbnail; unmount right away rather than waiting for the
  // dialog's "close" event, which can arrive late
  const requestClose = () => {
    ref.current?.close();
    onCloseRef.current();
  };

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    // capture phase, so Esc closes only the picture and not the lantern panel underneath
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      requestClose();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="lightbox"
      aria-label={alt}
      onClose={onClose}
      onClick={(e) => {
        e.stopPropagation(); // React bubbles this to the card or panel that holds the thumbnail
        requestClose();
      }}
    >
      <button type="button" className="lightbox-close" aria-label="Close image">
        <X size={22} strokeWidth={1.5} />
      </button>
      <figure className="lightbox-figure">
        <img src={src} alt={alt} />
        {caption ? <figcaption>{caption}</figcaption> : null}
      </figure>
    </dialog>
  );
}
