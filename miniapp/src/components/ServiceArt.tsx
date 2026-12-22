// Placeholder artwork per service category (same motifs as the website's ServiceArt).
// A real photo (Service.imageUrl) replaces it.

type Palette = { from: string; to: string; ink: string; accent: string };

const PALETTES: Record<string, Palette> = {
  massage: { from: "#e3f0eb", to: "#bcd9cd", ink: "#1f6f5c", accent: "#b58b3c" },
  facial: { from: "#fbe9ef", to: "#f1c6d4", ink: "#a8405f", accent: "#1f6f5c" },
  hair: { from: "#e6eff5", to: "#bfd5e4", ink: "#2d5f7c", accent: "#1f6f5c" },
  body: { from: "#f6efe2", to: "#e6d3ae", ink: "#8a6526", accent: "#1f6f5c" },
  nail: { from: "#f3e9f5", to: "#dcc5e3", ink: "#74457f", accent: "#c9557a" },
  combo: { from: "#e3f0eb", to: "#f1c6d4", ink: "#1f6f5c", accent: "#c9557a" },
};

function Motif({ category, p }: { category: string; p: Palette }) {
  const stroke = { fill: "none", stroke: p.ink, strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (category) {
    case "massage": // stacked warm stones
      return (
        <g>
          <ellipse cx="200" cy="196" rx="70" ry="17" fill={p.ink} opacity=".9" />
          <ellipse cx="200" cy="168" rx="54" ry="15" fill={p.ink} opacity=".75" />
          <ellipse cx="200" cy="143" rx="40" ry="12" fill={p.ink} opacity=".6" />
          <ellipse cx="200" cy="122" rx="26" ry="9" fill={p.accent} opacity=".85" />
          <path d="M184 98c4-8-4-12 0-20M200 96c4-8-4-12 0-20M216 98c4-8-4-12 0-20" {...stroke} opacity=".55" />
        </g>
      );
    case "facial": // leaf + drop
      return (
        <g>
          <path d="M150 190c0-60 40-95 100-100-4 62-40 100-100 100z" fill={p.ink} opacity=".18" />
          <path d="M150 190c0-60 40-95 100-100-4 62-40 100-100 100zM150 190l70-70" {...stroke} />
          <path d="M262 150c12 16 18 27 18 36a18 18 0 0 1-36 0c0-9 6-20 18-36z" fill={p.accent} opacity=".8" />
        </g>
      );
    case "hair": // flowing water
      return (
        <g {...stroke}>
          <path d="M110 120c30-20 60 20 90 0s60 20 90 0" />
          <path d="M110 150c30-20 60 20 90 0s60 20 90 0" opacity=".75" />
          <path d="M110 180c30-20 60 20 90 0s60 20 90 0" opacity=".5" />
          <circle cx="292" cy="96" r="7" fill={p.accent} stroke="none" opacity=".7" />
          <circle cx="112" cy="206" r="5" fill={p.accent} stroke="none" opacity=".5" />
        </g>
      );
    case "body": // salt bowl
      return (
        <g>
          <path d="M130 150h140a70 52 0 0 1-140 0z" fill={p.ink} opacity=".85" />
          <ellipse cx="200" cy="150" rx="70" ry="12" fill={p.accent} opacity=".9" />
          <circle cx="182" cy="132" r="6" fill={p.ink} opacity=".35" />
          <circle cx="204" cy="124" r="8" fill={p.ink} opacity=".3" />
          <circle cx="224" cy="134" r="5" fill={p.ink} opacity=".35" />
        </g>
      );
    case "nail": // polish bottle
      return (
        <g>
          <rect x="184" y="88" width="32" height="40" rx="6" fill={p.ink} />
          <path d="M160 128h80a10 10 0 0 1 10 10v58a14 14 0 0 1-14 14h-72a14 14 0 0 1-14-14v-58a10 10 0 0 1 10-10z" fill={p.accent} opacity=".85" />
          <path d="M176 150v38" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".45" />
        </g>
      );
    default: // lotus (combo / unknown)
      return (
        <g>
          <path d="M200 100c22 26 22 62 0 92-22-30-22-66 0-92z" fill={p.accent} opacity=".85" />
          <path d="M200 192c-10-34-36-58-74-62 6 38 36 60 74 62z" fill={p.ink} opacity=".7" />
          <path d="M200 192c10-34 36-58 74-62-6 38-36 60-74 62z" fill={p.ink} opacity=".7" />
          <path d="M150 204c30 10 70 10 100 0" fill="none" stroke={p.ink} strokeWidth="2.2" strokeLinecap="round" opacity=".5" />
        </g>
      );
  }
}

export default function ServiceArt({ category, id, imageUrl, className = "" }: { category: string; id: string; imageUrl?: string | null; className?: string }) {
  if (imageUrl) return <img src={imageUrl} alt="" className={`art ${className}`} loading="lazy" />;
  const p = PALETTES[category] ?? PALETTES.combo;
  const gid = `art-${id}`;
  return (
    <svg viewBox="40 20 320 260" role="presentation" aria-hidden="true" preserveAspectRatio="xMidYMid slice" className={`art ${className}`}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.from} />
          <stop offset="1" stopColor={p.to} />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${gid})`} />
      <circle cx="340" cy="40" r="90" fill="#fff" opacity=".22" />
      <circle cx="40" cy="280" r="110" fill="#fff" opacity=".16" />
      <Motif category={category} p={p} />
    </svg>
  );
}

export const categoryInk = (category: string) => (PALETTES[category] ?? PALETTES.combo).ink;
