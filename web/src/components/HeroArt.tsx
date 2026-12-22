// Hero illustration until real photos exist: an arched window, a lotus bowl, warm stones
// and rising steam. Inline SVG: no request, sharp on every screen, ~3 KB.
export default function HeroArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 560 520" role="presentation" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6e3ea" />
          <stop offset=".55" stopColor="#e3f0eb" />
          <stop offset="1" stopColor="#cfe5dc" />
        </linearGradient>
        <linearGradient id="hero-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#efe6d6" />
          <stop offset="1" stopColor="#e2d3b8" />
        </linearGradient>
        <linearGradient id="hero-bowl" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f6f5c" />
          <stop offset="1" stopColor="#165445" />
        </linearGradient>
        <clipPath id="hero-arch"><path d="M110 470V230a170 170 0 0 1 340 0v240z" /></clipPath>
      </defs>
      <rect width="560" height="520" rx="36" fill="#f7f5f0" />
      <g clipPath="url(#hero-arch)">
        <rect x="100" y="50" width="360" height="430" fill="url(#hero-sky)" />
        <circle cx="360" cy="170" r="46" fill="#fff" opacity=".7" />
        <path d="M100 330c60-40 120-40 180-10s120 30 180-10v170H100z" fill="#bcd9cd" opacity=".8" />
        <path d="M100 370c70-30 130-20 190 5s110 20 170-5v110H100z" fill="#8fbfad" opacity=".55" />
        {/* palm leaves */}
        <path d="M120 120c50 10 80 50 90 100-48-8-82-44-90-100z" fill="#1f6f5c" opacity=".28" />
        <path d="M150 90c40 30 54 76 46 120-36-24-56-70-46-120z" fill="#1f6f5c" opacity=".2" />
      </g>
      <path d="M110 470V230a170 170 0 0 1 340 0v240" fill="none" stroke="#dcd8cf" strokeWidth="10" />
      <rect x="40" y="440" width="480" height="80" fill="url(#hero-floor)" />
      {/* steam */}
      <g fill="none" stroke="#1f6f5c" strokeWidth="3" strokeLinecap="round" opacity=".35">
        <path d="M255 330c10-14-8-22 2-38s-6-24 4-38" />
        <path d="M285 324c10-14-8-22 2-38s-6-24 4-38" />
        <path d="M315 330c10-14-8-22 2-38s-6-24 4-38" />
      </g>
      {/* lotus bowl */}
      <path d="M190 400h180a90 52 0 0 1-180 0z" fill="url(#hero-bowl)" />
      <ellipse cx="280" cy="400" rx="90" ry="14" fill="#2b8a72" />
      <path d="M280 352c16 18 16 42 0 60-16-18-16-42 0-60z" fill="#c9557a" />
      <path d="M280 410c-8-24-26-40-52-42 4 26 24 40 52 42z" fill="#e48aa6" />
      <path d="M280 410c8-24 26-40 52-42-4 26-24 40-52 42z" fill="#e48aa6" />
      {/* stones */}
      <ellipse cx="430" cy="458" rx="52" ry="13" fill="#3a4a45" opacity=".9" />
      <ellipse cx="430" cy="438" rx="38" ry="11" fill="#5f6b67" />
      <ellipse cx="430" cy="421" rx="24" ry="8" fill="#b58b3c" />
      {/* candle */}
      <rect x="118" y="420" width="34" height="44" rx="6" fill="#fff" />
      <path d="M135 404c6 7 6 12 0 16-6-4-6-9 0-16z" fill="#e3a43a" />
    </svg>
  );
}
