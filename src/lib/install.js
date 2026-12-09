// "Install Anchored" as an app (desktop Chrome/Edge, Android). The browser offers this
// once the page qualifies; we keep its offer so Settings can show an Install button.
import { useEffect, useState } from 'react';

let offer = null;
let installedNow = false;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

/** Called once at start-up (main.jsx), before React, so the offer isn't missed. */
export function listenForInstall() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // we show our own gentle button instead of the browser's banner
    offer = e;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    offer = null;
    installedNow = true;
    emit();
  });
}

/** True when Anchored is running as its own app window, not in a browser tab. */
export function isStandalone() {
  if (typeof window === 'undefined') return false;
  const mm = (q) => window.matchMedia?.(q)?.matches;
  return !!(mm('(display-mode: standalone)') || mm('(display-mode: window-controls-overlay)') || mm('(display-mode: minimal-ui)') || window.navigator.standalone);
}

export async function promptInstall() {
  if (!offer) return 'unavailable';
  const e = offer;
  offer = null;
  emit();
  await e.prompt();
  const choice = await e.userChoice.catch(() => ({ outcome: 'dismissed' }));
  return choice?.outcome || 'dismissed';
}

export function useInstall() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, []);
  return { canPrompt: !!offer, standalone: isStandalone(), installedNow };
}
