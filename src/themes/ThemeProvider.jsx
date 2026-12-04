import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { THEMES, resolveTheme } from './themes.js';
import { roomForPath } from '../config/rooms.js';
import { useSettings } from '../store/hooks.js';
import { useTodayMode } from '../store/useDerived.js';
import { useNow } from '../hooks/useNow.js';
import { effectiveDefaultTheme } from './followDay.js';

/** Applies a theme's tokens to the page. */
export function applyTheme(id, reduceEffects = false) {
  const theme = THEMES[id] || THEMES.oxford;
  const root = document.documentElement;
  for (const [k, v] of Object.entries(theme.tokens)) root.style.setProperty(k, v);
  root.dataset.theme = id;
  // Native controls (dropdowns, date pickers, scrollbars) follow the theme too.
  root.style.colorScheme = theme.colorScheme || 'light';
  root.dataset.effects = reduceEffects ? 'reduced' : 'full';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.tokens['--bg']);
}

/** Picks the right theme for the current room (Courage is always Crimson & Gold). */
export default function ThemeProvider({ children }) {
  const { pathname } = useLocation();
  const settings = useSettings();
  const room = roomForPath(pathname);
  const mode = useTodayMode();
  const now = useNow();
  const defaultTheme = effectiveDefaultTheme(settings, now);
  const id = resolveTheme({ room, settings: { ...settings, defaultTheme }, softMode: !!mode?.softTheme });

  useEffect(() => {
    applyTheme(id, settings.reduceEffects);
  }, [id, settings.reduceEffects]);

  return children;
}
