import { useStore } from '../../store/index.js';

const TEXT = {
  synced: 'Saved · synced',
  pending: 'Saved · syncing…',
  offline: 'Saved on this device · will sync',
  error: 'Saved on this device · will sync',
};

export default function SyncIndicator() {
  const sync = useStore((s) => s.sync);
  return (
    <button
      className="min-h-11 rounded-full px-3 text-xs text-[color:var(--shell-muted)] hover:bg-white/10"
      onClick={() => useStore.getState().syncNow()}
      title={sync.error ? `Sync will retry by itself. (${sync.error})` : 'Tap to sync now'}
      aria-live="polite"
    >
      <span aria-hidden="true">{sync.state === 'synced' ? '● ' : '○ '}</span>
      {TEXT[sync.state] || TEXT.synced}
    </button>
  );
}
