import { useEffect, useState } from 'react';
import { useSettings } from '../store/hooks.js';

/** True when the device asks for less motion, or she turned on "Reduce effects". */
export function useReducedMotion() {
  const { reduceEffects } = useSettings();
  const [prefers, setPrefers] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = () => setPrefers(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return prefers || !!reduceEffects;
}
