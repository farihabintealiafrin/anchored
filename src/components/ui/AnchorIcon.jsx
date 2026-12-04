// The Anchored mark: a line-drawn anchor in the theme's colour (currentColor).
// The same drawing is the favicon (public/favicon.svg) and the app icons.
export const ANCHOR_PATHS = (
  <>
    <circle cx="256" cy="132" r="40" />
    <line x1="256" y1="172" x2="256" y2="408" />
    <line x1="188" y1="236" x2="324" y2="236" />
    <path d="M128 316 C 140 384, 196 412, 256 412 C 316 412, 372 384, 384 316" />
    <path d="M110 336 L128 300 L160 330" />
    <path d="M402 336 L384 300 L352 330" />
  </>
);

export default function AnchorIcon({ size = 28, className = '', title }) {
  return (
    <svg
      viewBox="96 80 320 352"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="26"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : 'true'}
      focusable="false"
    >
      {ANCHOR_PATHS}
    </svg>
  );
}
