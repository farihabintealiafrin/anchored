import { useClockOut } from '../../store/useDerived.js';
import { timeLabel } from '../../lib/dates.js';
import { useUi } from './uiStore.js';
import { Icon } from '../ui/RoomIcon.jsx';

/** Clock-out status for the top bar. Tap it to start the shutdown ritual. */
export function ClockOutStatus() {
  const { clockOutTime, clockedOut, shutdownDone } = useClockOut();
  const open = useUi((s) => s.open);
  const text = shutdownDone ? 'Clocked out · rest well' : clockedOut ? 'Time to rest · shutdown ritual' : `Clock-out ${timeLabel(clockOutTime)}`;
  return (
    <button
      type="button"
      onClick={() => open('shutdown')}
      className="flex min-h-11 items-center gap-1.5 rounded-full px-2 text-xs text-[color:var(--shell-muted)] hover:bg-[color:color-mix(in_srgb,var(--shell-text)_10%,transparent)]"
      aria-label={`${text}. Open the shutdown ritual`}
    >
      <Icon name="Sunset" size={14} />
      {text}
    </button>
  );
}

/** Thirty minutes before clock-out, a gentle banner with the way in to the ritual. */
export function ClockOutBanner() {
  const { clockOutTime, minutesLeft, shutdownDone } = useClockOut();
  const open = useUi((s) => s.open);
  if (shutdownDone || minutesLeft > 30 || minutesLeft <= 0) return null;
  return (
    <div role="status" className="anim-rise mx-4 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-soft bg-surface-2 px-4 py-3 text-sm text-ink md:mx-8">
      <span>Winding down soon, love. Clock-out is at {timeLabel(clockOutTime)}.</span>
      <button type="button" onClick={() => open('shutdown')} className="min-h-11 rounded-full bg-accent px-4 font-semibold text-accent-ink">
        Begin the shutdown ritual
      </button>
    </div>
  );
}
