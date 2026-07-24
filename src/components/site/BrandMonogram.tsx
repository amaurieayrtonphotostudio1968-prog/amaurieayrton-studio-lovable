import monogram from "@/assets/monogram-aa-gold.png";

export function BrandMonogram() {
  return (
    <div className="brand-monogram-wrap flex flex-col items-center justify-center py-10 md:py-16">
      <div className="brand-monogram-stage" aria-hidden="true">
        <div className="brand-monogram-rotor">
          <img
            src={monogram}
            alt=""
            className="brand-monogram-img"
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
      <div className="brand-monogram-caption text-center select-none">
        <span className="brand-monogram-photo block">PHOTO</span>
        <span className="brand-monogram-studio block">STUDIO</span>
      </div>
      <span className="sr-only">Amauri &amp; Ayrton Photo Studio</span>
      <style>{`
        .brand-monogram-stage {
          perspective: 1000px;
          width: clamp(140px, 26vw, 300px);
          aspect-ratio: 640 / 488;
          display: grid;
          place-items: center;
          overflow: visible;
        }
        .brand-monogram-rotor {
          width: 100%;
          height: 100%;
          transform-style: preserve-3d;
          transform-origin: 50% 50%;
          will-change: transform;
          animation: aaRotateY 12s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        .brand-monogram-img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          backface-visibility: visible;
          filter: drop-shadow(0 10px 22px rgba(122, 75, 18, 0.30));
          transform: translateZ(0);
        }
        @keyframes aaRotateY {
          0%   { transform: rotateY(0deg); }
          25%  { transform: rotateY(0deg); }
          40%  { transform: rotateY(90deg); }
          55%  { transform: rotateY(180deg); }
          70%  { transform: rotateY(270deg); }
          85%  { transform: rotateY(360deg); }
          100% { transform: rotateY(360deg); }
        }
        .brand-monogram-caption {
          margin-top: 0.75rem;
        }
        .brand-monogram-photo {
          font-family: var(--font-sans);
          font-weight: 700;
          font-size: clamp(1.15rem, 2vw, 1.85rem);
          letter-spacing: 0.32em;
          line-height: 1;
          color: var(--color-gold);
          padding-left: 0.32em;
        }
        .brand-monogram-studio {
          font-family: var(--font-sans);
          font-weight: 500;
          font-size: clamp(0.88rem, 1.3vw, 1.25rem);
          letter-spacing: 0.42em;
          line-height: 1;
          margin-top: 0.35rem;
          color: var(--color-gold);
          padding-left: 0.42em;
        }

        @media (prefers-reduced-motion: reduce) {
          .brand-monogram-rotor { animation: none; }
        }
      `}</style>
    </div>
  );
}
