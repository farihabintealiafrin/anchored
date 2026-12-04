import { Bookshelves, Grain } from './SidebarDecor.jsx';

// Atmosphere for the main page, behind all content. Inline SVG and CSS only, always soft,
// and switched off (or stilled) by "Reduce effects" and reduced motion. See .main-decor in index.css.

function InkWash() {
  return (
    <svg className="decor-ink" viewBox="0 0 400 400" aria-hidden="true" focusable="false">
      <filter id="ink-bleed" x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="7" />
        <feDisplacementMap in="SourceGraphic" scale="60" />
        <feGaussianBlur stdDeviation="14" />
      </filter>
      <g filter="url(#ink-bleed)">
        <path d="M-40 -40 H 260 C 250 60, 190 120, 120 150 C 70 172, 20 200, -40 260 Z" fill="#2c3440" opacity="0.55" />
        <path d="M-40 -40 H 150 C 140 40, 90 80, -40 140 Z" fill="#1f2833" opacity="0.5" />
      </g>
    </svg>
  );
}

function Vine() {
  return (
    <svg className="decor-vine" viewBox="0 0 260 300" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M260 0 C 220 30, 230 80, 190 110 C 150 140, 170 190, 130 220 C 100 242, 110 270, 86 296" />
        {[
          [228, 46, -30], [214, 92, 20], [188, 118, -40], [172, 160, 25], [150, 196, -35], [124, 228, 20], [106, 266, -30],
        ].map(([x, y, r], i) => (
          <path key={i} d="M0 0 C 8 -10, 22 -10, 28 0 C 22 10, 8 10, 0 0 Z M0 0 L 24 0" transform={`translate(${x} ${y}) rotate(${r})`} />
        ))}
        <path d="M204 70 C 196 64, 196 56, 202 52" />
        <path d="M160 144 C 152 140, 150 132, 156 128" />
      </g>
    </svg>
  );
}

export default function MainDecor() {
  return (
    <div className="main-decor" aria-hidden="true">
      <div className="decor decor-oxford">
        <Bookshelves className="decor-shelves left" />
        <Bookshelves className="decor-shelves right" />
        <div className="decor-vignette" />
        <div className="decor-lamp" />
        <Grain id="paper-grain-oxford" frequency={0.75} className="decor-paper-grain" />
      </div>
      <div className="decor decor-paper">
        <InkWash />
      </div>
      <div className="decor decor-botanical">
        <Vine />
      </div>
    </div>
  );
}
