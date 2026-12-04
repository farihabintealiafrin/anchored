// Tailwind reads colours and fonts from the theme's CSS variables (see src/themes/).
// Switching theme only swaps the variables, so every component follows instantly.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-2': 'var(--surface-2)',
        ink: 'var(--text)',
        muted: 'var(--muted)',
        accent: 'var(--accent)',
        'accent-ink': 'var(--accent-ink)',
        accent2: 'var(--accent-2)',
        line: 'var(--border)',
        ring: 'var(--ring)',
      },
      fontFamily: {
        heading: 'var(--font-heading)',
        body: 'var(--font-body)',
        arabic: ['Amiri', 'serif'],
      },
      borderRadius: { soft: '1.25rem' },
      transitionTimingFunction: { gentle: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    },
  },
};
