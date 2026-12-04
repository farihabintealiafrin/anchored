// WCAG contrast ratio between two hex colours (used by the theme tests).
function lum(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Text/background pairs every theme must pass at WCAG AA (4.5:1). */
export const PAIRS = [
  ['--text', '--surface'],
  ['--text', '--surface-2'],
  ['--muted', '--surface'],
  ['--muted', '--surface-2'],
  ['--accent', '--surface'],
  ['--accent', '--surface-2'], // accent links and labels inside soft tiles
  ['--accent-ink', '--accent'],
  ['--shell-text', '--bg'],
  ['--shell-muted', '--bg'],
  ['--shell-text', '--panel'],
  ['--shell-muted', '--panel'],
];

/** Icons and other marks (not text) need 3:1 against what they sit on (WCAG 1.4.11). */
export const MARK_PAIRS = [
  ['--brand', '--panel'],
  ['--accent', '--surface'],
];
