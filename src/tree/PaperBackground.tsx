export default function PaperBackground() {
  return (
    <div className="paper" aria-hidden="true">
      <svg className="paper-layer paper-crumple" width="100%" height="100%">
        <filter id="paperCrumple" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="5" seed="4" result="n" />
          <feDiffuseLighting in="n" lightingColor="#ffffff" surfaceScale="3.6">
            <feDistantLight azimuth="225" elevation="68" />
          </feDiffuseLighting>
        </filter>
        <rect width="100%" height="100%" filter="url(#paperCrumple)" />
      </svg>
      <svg className="paper-layer paper-speckle" width="100%" height="100%">
        <filter id="paperSpeckle" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="1" seed="9" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.16  0 0 0 0 0.13  0 0 0 0 0.11  -24 0 0 0 7.7" />
        </filter>
        <rect width="100%" height="100%" filter="url(#paperSpeckle)" />
      </svg>
    </div>
  );
}
