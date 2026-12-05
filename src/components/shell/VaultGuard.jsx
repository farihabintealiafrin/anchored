import { useEffect } from 'react';
import { useStore } from '../../store/index.js';
import { useSettings } from '../../store/hooks.js';
import { useVault, lockVault, refreshVault, touchVault } from '../../store/vault.js';

/**
 * Keeps the Private Journal safe: it locks after the idle time in Settings, when the tab
 * or app is hidden, and on sign-out. While open, new or synced entries are decrypted.
 */
export default function VaultGuard() {
  const { autoLockMinutes = 5 } = useSettings();
  const unlocked = useVault((v) => v.status === 'unlocked');
  const vaultRecords = useStore((s) => s.collections.vault);
  const status = useStore((s) => s.status);

  useEffect(() => {
    if (unlocked) refreshVault();
  }, [unlocked, vaultRecords]);

  useEffect(() => {
    if (status !== 'ready') lockVault();
  }, [status]);

  useEffect(() => {
    if (!unlocked) return undefined;
    const onHide = () => document.visibilityState === 'hidden' && lockVault();
    const onActive = () => touchVault();
    const tick = setInterval(() => {
      const { lastActive } = useVault.getState();
      if (Date.now() - lastActive > Math.max(1, Number(autoLockMinutes) || 5) * 60000) lockVault();
    }, 15000);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', lockVault);
    for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, onActive, { passive: true });
    return () => {
      clearInterval(tick);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', lockVault);
      for (const ev of ['pointerdown', 'keydown']) window.removeEventListener(ev, onActive);
    };
  }, [unlocked, autoLockMinutes]);

  return null;
}
