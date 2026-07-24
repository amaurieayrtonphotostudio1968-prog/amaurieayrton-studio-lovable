import monogram from "@/assets/monogram-aa-gold.png";

export function LocationLogo() {
  return (
    <div className="location-logo flex flex-col items-center">
      <img
        src={monogram}
        alt=""
        className="location-logo-monogram"
        loading="lazy"
        decoding="async"
      />
      <div className="location-logo-caption text-center select-none">
        <span className="location-logo-photo block">PHOTO</span>
        <span className="location-logo-studio block">STUDIO</span>
      </div>
      <span className="sr-only">Amauri &amp; Ayrton Photo Studio</span>
      <style>{`
        .location-logo {
          flex: 0 0 auto;
        }
        .location-logo-monogram {
          width: clamp(90px, 14vw, 150px);
          height: auto;
          display: block;
          filter: drop-shadow(0 6px 14px rgba(122, 75, 18, 0.28));
        }
        .location-logo-caption {
          margin-top: 0.5rem;
        }
        .location-logo-photo {
          font-family: var(--font-sans);
          font-weight: 700;
          font-size: clamp(0.72rem, 1.1vw, 1rem);
          letter-spacing: 0.3em;
          line-height: 1;
          color: var(--color-ink);
          padding-left: 0.3em;
        }
        .location-logo-studio {
          font-family: var(--font-sans);
          font-weight: 500;
          font-size: clamp(0.58rem, 0.75vw, 0.78rem);
          letter-spacing: 0.38em;
          line-height: 1;
          margin-top: 0.3rem;
          color: var(--color-gold);
          padding-left: 0.38em;
        }
      `}</style>
    </div>
  );
}
