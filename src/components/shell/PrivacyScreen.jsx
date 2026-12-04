import { useEffect, useState } from 'react';
import { useSettings } from '../../store/hooks.js';
import { useIdle } from '../../hooks/useIdle.js';
import AnchorIcon from '../ui/AnchorIcon.jsx';

/**
 * Hides content when the app goes to the background (so the phone's app-switcher
 * preview shows nothing), and optionally blurs it after a few idle minutes.
 */
export default function PrivacyScreen() {
  const { privacyBlur, privacyBlurMinutes } = useSettings();
  const idle = useIdle(privacyBlurMinutes || 3, privacyBlur);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const onVis = () => setHidden(document.visibilityState === 'hidden');
    const onBlur = () => setHidden(true);
    const onFocus = () => setHidden(false);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', onBlur);
    window.addEventListener('pageshow', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', onBlur);
      window.removeEventListener('pageshow', onFocus);
    };
  }, []);

  const covered = hidden || (privacyBlur && idle);
  useEffect(() => {
    document.documentElement.classList.toggle('privacy-blur', covered);
  }, [covered]);

  if (!covered) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/30 text-center" aria-hidden={hidden}>
      <p className="flex items-center gap-3 font-heading text-3xl text-[color:var(--shell-text)]">
        <AnchorIcon size={30} />
        Resting. Tap to come back.
      </p>
    </div>
  );
}
