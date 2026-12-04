import { useStore } from '../../store/index.js';
import { Icon } from '../ui/RoomIcon.jsx';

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
      className="flex min-h-11 items-center gap-1.5 rounded-full px-2 text-xs text-[color:var(--shell-muted)] hover:bg-[color:color-mix(in_srgb,var(--shell-text)_10%,transparent)]"
      onClick={() => useStore.getState().syncNow()}
      title={sync.error ? `Sync will retry by itself. (${sync.error})` : 'Tap to sync now'}
      aria-live="polite"
    >
      <Icon name={sync.state === 'synced' || sync.state === 'pending' ? 'Cloud' : 'CloudOff'} size={14} />
      {TEXT[sync.state] || TEXT.synced}
    </button>
  );
}
