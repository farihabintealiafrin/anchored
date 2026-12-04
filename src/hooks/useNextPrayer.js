import { useMemo } from 'react';
import { nextPrayer } from '../lib/prayerTimes.js';
import { useNow } from './useNow.js';

export function useNextPrayer(prayerSettings) {
  const now = useNow(30000);
  return useMemo(() => {
    const p = nextPrayer(prayerSettings, now);
    return p ? { ...p, msLeft: p.time - now } : null;
  }, [prayerSettings, now]);
}
