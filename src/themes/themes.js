// The six themes. Each is a set of CSS variables (tokens).
// Components only ever use the tokens, so a theme switch is instant.
export const THEMES = {
  oxford: {
    colorScheme: 'light',
    label: 'Candlelit Oxford Library',
    tokens: {
      '--bg': '#2a1d16',
      '--bg-effect': 'radial-gradient(ellipse at 20% 0%, rgba(214,163,84,0.18), transparent 55%), radial-gradient(ellipse at 90% 100%, rgba(120,60,30,0.35), transparent 60%)',
      '--surface': '#f3e9d2',
      '--surface-2': '#e8dbbd',
      '--text': '#2b1c12',
      '--muted': '#6b5643',
      '--accent': '#8a5a2b',
      '--accent-ink': '#fffaf0',
      '--accent-2': '#b8893b',
      '--border': '#d4c29b',
      '--ring': '#b8893b',
      '--shell-text': '#f3e9d2',
      '--shell-muted': '#cdb894',
      '--font-heading': "'Cormorant Garamond', 'EB Garamond', Georgia, serif",
      '--font-body': "'Nunito Sans', Inter, system-ui, sans-serif",
    },
  },
  botanical: {
    colorScheme: 'light',
    label: 'Serene Botanical Sanctuary',
    tokens: {
      '--bg': '#e7ece3',
      '--bg-effect': 'radial-gradient(circle at 85% 10%, rgba(143,170,140,0.35), transparent 50%), radial-gradient(circle at 10% 90%, rgba(196,210,190,0.6), transparent 55%)',
      '--surface': '#fbfaf5',
      '--surface-2': '#eef2ea',
      '--text': '#24332a',
      '--muted': '#5a6b5f',
      '--accent': '#4f7360',
      '--accent-ink': '#ffffff',
      '--accent-2': '#8faa8c',
      '--border': '#d3ddd0',
      '--ring': '#4f7360',
      '--shell-text': '#24332a',
      '--shell-muted': '#5a6b5f',
      '--font-heading': "'Cormorant Garamond', Georgia, serif",
      '--font-body': "'Nunito Sans', system-ui, sans-serif",
    },
  },
  crimson: {
    colorScheme: 'dark',
    label: 'Crimson & Gold Atelier',
    tokens: {
      '--bg': '#2a070d',
      '--bg-effect': 'radial-gradient(ellipse at 50% 0%, rgba(212,175,55,0.14), transparent 60%), linear-gradient(160deg, #4A0E17 0%, #2a070d 70%)',
      '--surface': '#3a0f17',
      '--surface-2': '#4A0E17',
      '--text': '#f6e9d0',
      '--muted': '#d9bf94',
      '--accent': '#D4AF37',
      '--accent-ink': '#2a070d',
      '--accent-2': '#7A1C24',
      '--border': '#6b2a31',
      '--ring': '#D4AF37',
      '--shell-text': '#f6e9d0',
      '--shell-muted': '#d9bf94',
      '--font-heading': "'Cormorant Garamond', Georgia, serif",
      '--font-body': "'Nunito Sans', system-ui, sans-serif",
    },
  },
  midnight: {
    colorScheme: 'dark',
    label: 'Midnight Starlight Focus',
    tokens: {
      '--bg': '#12142a',
      '--bg-effect': 'radial-gradient(1px 1px at 20% 30%, rgba(255,255,255,0.7), transparent), radial-gradient(1px 1px at 70% 20%, rgba(255,255,255,0.5), transparent), radial-gradient(1px 1px at 40% 80%, rgba(255,255,255,0.4), transparent), radial-gradient(1px 1px at 85% 65%, rgba(255,255,255,0.6), transparent), linear-gradient(180deg, #12142a, #1b1d33)',
      '--surface': '#1f2240',
      '--surface-2': '#272b4f',
      '--text': '#e8e9f5',
      '--muted': '#a9acc9',
      '--accent': '#9fb3ff',
      '--accent-ink': '#12142a',
      '--accent-2': '#c9b6ff',
      '--border': '#353a66',
      '--ring': '#9fb3ff',
      '--shell-text': '#e8e9f5',
      '--shell-muted': '#a9acc9',
      '--font-heading': "'Cormorant Garamond', Georgia, serif",
      '--font-body': "'Nunito Sans', system-ui, sans-serif",
    },
  },
  paper: {
    colorScheme: 'light',
    label: 'Minimal Daylight Paper',
    tokens: {
      '--bg': '#f7f5f0',
      '--bg-effect': 'none',
      '--surface': '#ffffff',
      '--surface-2': '#f1eee7',
      '--text': '#1c1b19',
      '--muted': '#5f5b53',
      '--accent': '#1c1b19',
      '--accent-ink': '#ffffff',
      '--accent-2': '#8a7f6b',
      '--border': '#e2ddd2',
      '--ring': '#1c1b19',
      '--shell-text': '#1c1b19',
      '--shell-muted': '#5f5b53',
      '--font-heading': "'Cormorant Garamond', Georgia, serif",
      '--font-body': "'Nunito Sans', system-ui, sans-serif",
    },
  },
  fajr: {
    colorScheme: 'light',
    label: 'Fajr Dawn',
    tokens: {
      '--bg': '#f3dfe0',
      '--bg-effect': 'linear-gradient(170deg, #fbd9c4 0%, #f3dfe0 40%, #d9d2ee 100%)',
      '--surface': '#fffaf7',
      '--surface-2': '#f7ecee',
      '--text': '#3a2d3f',
      '--muted': '#6e5f73',
      '--accent': '#8a5f8f',
      '--accent-ink': '#ffffff',
      '--accent-2': '#e0a37f',
      '--border': '#ead8dc',
      '--ring': '#8a5f8f',
      '--shell-text': '#3a2d3f',
      '--shell-muted': '#6e5f73',
      '--font-heading': "'Cormorant Garamond', Georgia, serif",
      '--font-body': "'Nunito Sans', system-ui, sans-serif",
    },
  },
};

export const THEME_IDS = Object.keys(THEMES);

/**
 * Which theme a room should show.
 * Order: a room's fixed look (Courage) → her per-room choice → her default.
 * Low-Energy mode softens to Botanical unless the room has a fixed look.
 */
export function resolveTheme({ room, settings, softMode = false }) {
  if (room?.fixedTheme) return room.fixedTheme;
  const perRoom = settings?.themePerRoom?.[room?.id];
  if (perRoom && THEMES[perRoom]) return perRoom;
  if (softMode) return 'botanical';
  const fallback = settings?.defaultTheme;
  return THEMES[fallback] ? fallback : 'oxford';
}
