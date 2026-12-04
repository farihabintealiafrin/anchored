import { useSettings } from '../../store/hooks.js';
import { useNow } from '../../hooks/useNow.js';
import { minutesUntil, timeLabel } from '../../lib/dates.js';

/** Clock-out status for the top bar. The full shutdown ritual arrives in Phase 3. */
export function ClockOutStatus() {
  const { clockOutTime } = useSettings();
  const now = useNow();
  const mins = minutesUntil(clockOutTime, now);
  const text = mins <= 0 ? 'Clocked out · rest well' : `Clock-out ${timeLabel(clockOutTime)}`;
  return <span className="text-xs text-[color:var(--shell-muted)]">🌙 {text}</span>;
}

/** Thirty minutes before clock-out, a gentle banner. */
export function ClockOutBanner() {
  const { clockOutTime } = useSettings();
  const now = useNow();
  const mins = minutesUntil(clockOutTime, now);
  if (mins > 30 || mins <= 0) return null;
  return (
    <div role="status" className="anim-rise mx-4 mt-2 rounded-soft bg-surface-2 px-4 py-3 text-sm text-ink md:mx-8">
      Winding down soon, love. Clock-out is at {timeLabel(clockOutTime)}.
    </div>
  );
}
