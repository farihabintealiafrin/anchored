// Atmosphere behind the sidebar, one set per theme. Drawn with inline SVG and CSS only.
// It is always soft, blurred and low-contrast, sits behind the text, and is hidden when
// "Reduce effects" or the device's reduced-motion setting is on (see .sidebar-decor in index.css).

const SPINES = ['#6e1f1f', '#4a2a17', '#24402e', '#7a5a2a', '#5a1a24', '#3b2a1c', '#2f4a3a', '#8a6a35'];

/** Rows of muted book spines, built once from a fixed pattern so it never shifts. */
export function Bookshelves({ className = 'decor-books' }) {
  const rows = [];
  for (let r = 0; r < 7; r++) {
    const y = 40 + r * 130;
    let x = 6;
    let i = r * 3;
    while (x < 250) {
      const w = 9 + ((i * 7) % 11);
      const h = 78 + ((i * 13) % 30);
      const lean = i % 9 === 4 ? 6 : 0;
      rows.push(<rect key={`${r}-${i}`} x={x} y={y + (108 - h)} width={w} height={h} rx="1.5" fill={SPINES[i % SPINES.length]} transform={lean ? `rotate(${lean} ${x} ${y + 108})` : undefined} />);
      x += w + 1.5 + (i % 5 === 0 ? 3 : 0);
      i++;
    }
    rows.push(<rect key={`shelf-${r}`} x="0" y={y + 108} width="256" height="7" fill="#2b1a0f" />);
  }
  return (
    <svg className={className} viewBox="0 0 256 940" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      {rows}
    </svg>
  );
}

/** A fine gold frame corner: a clean L with a second, inner rule. No curls. */
function FrameCorner({ className }) {
  return (
    <svg className={`decor-corner ${className}`} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#D4AF37" strokeWidth="1" strokeLinecap="square">
        <path d="M1 30 V1 H30" />
        <path d="M5 20 V5 H20" opacity="0.7" />
      </g>
    </svg>
  );
}

/** Fine noise from SVG feTurbulence: leather on the Oxford sidebar, paper on the main page. */
export function Grain({ id, frequency = 0.9, className }) {
  return (
    <svg className={className} aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <filter id={id} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency={frequency} numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
  );
}

/** A small cluster of line-drawn leaves and eucalyptus sprigs. */
export function Sprigs({ className = 'decor-sprigs' }) {
  return (
    <svg className={className} viewBox="0 0 240 180" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        {/* eucalyptus sprig, round leaves along a curved stem */}
        <path d="M40 178 C 50 140, 62 100, 92 60" />
        {[[52, 146, 9], [60, 124, 8], [70, 104, 7.5], [80, 86, 6.5], [90, 68, 5.5]].map(([x, y, r], i) => (
          <g key={i}>
            <ellipse cx={x - 10} cy={y - 2} rx={r} ry={r * 0.8} />
            <ellipse cx={x + 9} cy={y - 6} rx={r * 0.9} ry={r * 0.72} />
          </g>
        ))}
        {/* long leaf */}
        <path d="M120 178 C 118 140, 124 100, 150 50" />
        <path d="M150 50 C 110 70, 98 120, 120 160 C 146 140, 160 100, 150 50 Z" />
        <path d="M126 140 C 120 132, 116 124, 114 114" />
        <path d="M132 112 C 128 104, 124 96, 124 88" />
        {/* second eucalyptus sprig, leaning right */}
        <path d="M170 178 C 176 150, 190 120, 222 96" />
        {[[178, 156, 7], [188, 136, 6.5], [200, 120, 6], [212, 106, 5]].map(([x, y, r], i) => (
          <g key={i}>
            <ellipse cx={x - 8} cy={y - 4} rx={r} ry={r * 0.8} />
            <ellipse cx={x + 8} cy={y + 2} rx={r * 0.9} ry={r * 0.72} />
          </g>
        ))}
        {/* small leaf in front */}
        <path d="M92 178 C 92 166, 96 156, 106 146 C 108 160, 102 172, 92 178 Z" />
      </g>
    </svg>
  );
}

const STARS = [
  [30, 60, 1.4], [190, 40, 1], [120, 150, 1.2], [220, 220, 0.9], [60, 300, 1.1], [170, 380, 1.3],
  [40, 470, 0.9], [210, 540, 1.2], [110, 620, 1], [30, 720, 1.3], [190, 790, 0.9], [130, 880, 1.1],
];

function Stars() {
  return (
    <svg className="decor-stars" viewBox="0 0 256 940" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      {STARS.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#e8e9f5" />
      ))}
    </svg>
  );
}

export default function SidebarDecor() {
  return (
    <div className="sidebar-decor" aria-hidden="true">
      <div className="decor decor-oxford">
        <Bookshelves />
        <Grain id="leather-grain" frequency={1.1} className="decor-leather" />
        <div className="decor-glow" />
        <div className="decor-tooling" />
      </div>
      <div className="decor decor-crimson">
        <FrameCorner className="tl" />
        <FrameCorner className="tr" />
        <FrameCorner className="bl" />
        <FrameCorner className="br" />
      </div>
      <div className="decor decor-botanical">
        <Sprigs />
      </div>
      <div className="decor decor-midnight">
        <Stars />
      </div>
    </div>
  );
}

/** The paper theme's printed fleuron (❦, drawn as SVG), shown just under the name. */
export function Fleuron() {
  return (
    <svg className="sidebar-fleuron" viewBox="0 0 64 32" aria-hidden="true" focusable="false">
      {/* A hedera leaf on its side, with a curling stem, like a printer's ❦ */}
      <path d="M30 16 C 26 8, 32 2, 40 4 C 48 6, 54 12, 58 16 C 54 20, 48 26, 40 28 C 32 30, 26 24, 30 16 Z" fill="currentColor" />
      <path d="M34 16 L 52 16" stroke="var(--panel)" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M30 16 C 20 16, 12 14, 10 9 C 8.5 4.5, 14 3, 15 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
