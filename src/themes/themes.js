// The seven themes. Each is a set of CSS variables (tokens).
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
      '--accent': '#80522a',
      '--accent-ink': '#fffaf0',
      '--accent-2': '#b8893b',
      '--border': '#d4c29b',
      '--ring': '#b8893b',
      '--shell-text': '#f3e9d2',
      '--shell-muted': '#cdb894',
      '--panel': '#1f150e', // sidebar colour (solid, used for the contrast check)
      '--panel-bg': 'linear-gradient(180deg, #24180f, #1d130c)',
      '--panel-edge': '#b8893b',
      '--brand': '#c99a4a', // the anchor and other line marks on the sidebar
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
      '--shell-muted': '#3f4d44',
      '--panel': '#e3ebde', // sidebar colour (solid, used for the contrast check)
      '--panel-bg': 'rgba(227,235,222,0.8)',
      '--panel-edge': '#a9bca3',
      '--brand': '#4f7360', // the anchor and other line marks on the sidebar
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
      '--panel': '#20050a', // sidebar colour (solid, used for the contrast check)
      '--panel-bg': 'radial-gradient(ellipse at 30% 20%, rgba(120,20,35,0.35), transparent 60%), #20050a',
      '--panel-edge': '#D4AF37',
      '--brand': '#D4AF37', // the anchor and other line marks on the sidebar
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
      '--panel': '#0b0d1f', // sidebar colour (solid, used for the contrast check)
      '--panel-bg': 'linear-gradient(180deg, #0b0d1f, #0e1026)',
      '--panel-edge': '#2b2f55',
      '--brand': '#9fb3ff', // the anchor and other line marks on the sidebar
      '--font-heading': "'Cormorant Garamond', Georgia, serif",
      '--font-body': "'Nunito Sans', system-ui, sans-serif",
    },
  },
  paper: {
    colorScheme: 'light',
    label: 'Minimal Daylight Paper',
    tokens: {
      '--bg': '#f7f5f0',
      // Cream to warm ivory, with a faint warm light from the top-left corner.
      '--bg-effect':
        'radial-gradient(ellipse 70% 55% at 0% 0%, rgba(255, 236, 200, 0.55), transparent 70%), linear-gradient(160deg, #faf7f0 0%, #f6f1e6 55%, #f1eadb 100%)',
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
      '--panel': '#efe9dc', // sidebar colour (solid, used for the contrast check)
      '--panel-bg': '#efe9dc',
      '--panel-edge': '#1c1b19',
      '--brand': '#1c1b19', // the anchor and other line marks on the sidebar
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
      '--accent': '#805785',
      '--accent-ink': '#ffffff',
      '--accent-2': '#e0a37f',
      '--border': '#ead8dc',
      '--ring': '#8a5f8f',
      '--shell-text': '#3a2d3f',
      '--shell-muted': '#5c4e61',
      '--panel': '#f6e7e6', // sidebar colour (solid, used for the contrast check)
      '--panel-bg': 'rgba(255,247,244,0.5)',
      '--panel-edge': '#e5cfd6',
      '--brand': '#8a5f8f', // the anchor and other line marks on the sidebar
      '--font-heading': "'Cormorant Garamond', Georgia, serif",
      '--font-body': "'Nunito Sans', system-ui, sans-serif",
    },
  },
  // Low-stimulation theme: true black (the black of a switched-off phone screen), soft off-white
  // text, greys only, no atmosphere and almost no motion (see html[data-theme='lightsout'] in index.css).
  lightsout: {
    colorScheme: 'dark',
    label: 'Lights Out',
    tokens: {
      '--bg': '#000000',
      '--bg-effect': 'none',
      '--surface': '#000000',
      '--surface-2': '#0d0d0d',
      '--text': '#dcdcdc',
      '--muted': '#8f8f8f',
      '--accent': '#c8c8c8',
      '--accent-ink': '#000000',
      '--accent-2': '#5c5c5c',
      '--border': '#222222',
      '--ring': '#9a9a9a',
      '--shell-text': '#dcdcdc',
      '--shell-muted': '#8f8f8f',
      '--panel': '#000000', // sidebar colour (solid, used for the contrast check)
      '--panel-bg': '#000000',
      '--panel-edge': '#1c1c1c',
      '--brand': '#a8a8a8', // the anchor and other line marks on the sidebar
      '--font-heading': "'Cormorant Garamond', Georgia, serif",
      '--font-body': "'Nunito Sans', system-ui, sans-serif",
    },
  },
};

export const THEME_IDS = Object.keys(THEMES);

/**
 * Which theme a room should show.
 * Order: a room's fixed look (Courage) → her per-room choice → her default.
 * Low-Energy mode softens to Botanical unless the room has a fixed look, or she is already
 * in Lights Out (which is quieter still).
 */
export function resolveTheme({ room, settings, softMode = false }) {
  if (room?.fixedTheme) return room.fixedTheme;
  const perRoom = settings?.themePerRoom?.[room?.id];
  if (perRoom && THEMES[perRoom]) return perRoom;
  const fallback = settings?.defaultTheme;
  if (softMode && fallback !== 'lightsout') return 'botanical';
  return THEMES[fallback] ? fallback : 'oxford';
}
