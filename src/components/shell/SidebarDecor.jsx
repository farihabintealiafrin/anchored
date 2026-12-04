// Atmosphere behind the sidebar, one set per theme. Drawn with inline SVG and CSS only.
// It is always soft, blurred and low-contrast, sits behind the text, and is hidden when
// "Reduce effects" or the device's reduced-motion setting is on (see .sidebar-decor in index.css).

const SPINES = ['#6e1f1f', '#4a2a17', '#24402e', '#7a5a2a', '#5a1a24', '#3b2a1c', '#2f4a3a', '#8a6a35'];

/** Rows of muted book spines, built once from a fixed pattern so it never shifts. */
function Bookshelves() {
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
    <svg className="decor-books" viewBox="0 0 256 940" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      {rows}
    </svg>
  );
}

function Brocade({ className }) {
  return (
    <svg className={`decor-brocade ${className}`} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#D4AF37" strokeWidth="1" strokeLinecap="round">
        <path d="M2 2 H30 M2 2 V30" />
        <path d="M2 14 C 12 14, 14 12, 14 2" />
        <path d="M2 24 C 18 24, 24 18, 24 2" />
        <circle cx="14" cy="14" r="3" />
        <path d="M18 18 C 26 18, 30 24, 30 30 C 24 30, 18 26, 18 18 Z" />
        <circle cx="34" cy="6" r="1.2" />
        <circle cx="6" cy="34" r="1.2" />
      </g>
    </svg>
  );
}

function Leaf() {
  return (
    <svg className="decor-leaf" viewBox="0 0 120 160" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M60 154 C 58 120, 60 70, 92 14" />
        <path d="M92 14 C 40 30, 20 80, 44 122 C 70 110, 100 70, 92 14 Z" />
        <path d="M66 100 C 56 92, 48 84, 42 72" />
        <path d="M74 76 C 66 70, 60 62, 56 50" />
        <path d="M82 52 C 76 46, 72 40, 70 32" />
        <path d="M60 120 C 74 112, 82 102, 86 92" />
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
        <div className="decor-glow" />
      </div>
      <div className="decor decor-crimson">
        <Brocade className="tl" />
        <Brocade className="tr" />
        <Brocade className="bl" />
        <Brocade className="br" />
      </div>
      <div className="decor decor-botanical">
        <Leaf />
      </div>
      <div className="decor decor-midnight">
        <Stars />
      </div>
    </div>
  );
}
