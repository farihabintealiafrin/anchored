import { useState } from 'react';
import { format } from 'date-fns';
import { useSettings } from '../../store/hooks.js';
import { useStore } from '../../store/index.js';
import { useNow } from '../../hooks/useNow.js';
import { useNextPrayer } from '../../hooks/useNextPrayer.js';
import { greeting, gregorianLabel, countdownLabel, daysAgo } from '../../lib/dates.js';
import { useClockOut, useTodayMode } from '../../store/useDerived.js';
import { hijriLabel } from '../../lib/hijri.js';
import ThemePicker from '../ui/ThemePicker.jsx';
import { Icon } from '../ui/RoomIcon.jsx';
import { themeChoice, effectiveDefaultTheme } from '../../themes/followDay.js';
import { BACKUP_REMINDER_DAYS } from '../../config/app.js';
import { useUi } from './uiStore.js';
import { ClockOutStatus } from './ClockOut.jsx';
import SyncIndicator from './SyncIndicator.jsx';

// A different greeting each time the app opens; tapping it shows another.
const OPEN_SHUFFLE = Math.floor(Math.random() * 1000);

/** The time right now, ticking quietly. */
export function Clock() {
  const now = useNow(1000);
  return (
    <time dateTime={format(now, 'HH:mm')} className="tabular-nums" data-testid="topbar-clock">
      {format(now, 'h:mm a')}
    </time>
  );
}

export default function TopBar() {
  const [shuffle, setShuffle] = useState(OPEN_SHUFFLE);
  const settings = useSettings();
  const now = useNow();
  const prayer = useNextPrayer(settings.prayer);
  const lastBackupAt = useStore((s) => s.lastBackupAt);
  const open = useUi((s) => s.open);
  const { evening: clockedOut } = useClockOut();
  const mode = useTodayMode();
  const backupDays = daysAgo(lastBackupAt, now);
  const nudgeBackup = backupDays === null || backupDays >= BACKUP_REMINDER_DAYS;

  function setTheme(id) {
    useStore.getState().setSingleton('settings', themeChoice(settings, id, now));
  }

  const quiet = 'flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full px-3 text-sm text-[color:var(--shell-text)] hover:bg-[color:color-mix(in_srgb,var(--shell-text)_10%,transparent)]';

  return (
    <header className="flex flex-col gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] md:px-8 md:pt-[max(1.5rem,env(safe-area-inset-top))]">
      {/* One layout for every theme: greeting takes the space, controls never wrap. */}
      <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between md:gap-4">
        <div className="min-w-0 md:flex-1">
          <button
            type="button"
            onClick={() => setShuffle((x) => x + 1)}
            title="Tap for another greeting"
            className="block text-left font-heading text-2xl leading-tight text-[color:var(--shell-text)] md:text-3xl"
          >
            {greeting(settings.name, now, { clockedOut, lowEnergy: !!mode?.floorsOn, shuffle })}
          </button>
          <p className="text-sm text-[color:var(--shell-muted)]">
            {gregorianLabel(now)} · <span lang="en">{hijriLabel(now, settings.hijriOffset)}</span> · <Clock />
          </p>
        </div>
        <div className="flex shrink-0 flex-nowrap items-center gap-1" data-testid="topbar-controls">
          <button onClick={() => open('palette')} className={quiet} aria-label="Search and commands (Ctrl or Command + K)">
            <Icon name="Search" />
            <span className="hidden xl:inline">Search</span>
            <kbd className="hidden text-xs opacity-70 xl:inline">⌘K</kbd>
          </button>
          <ThemePicker value={effectiveDefaultTheme(settings, now)} onChange={setTheme} compact />
          <button onClick={() => open('backup')} className={`relative ${quiet}`} aria-label={nudgeBackup ? 'Backup (it has been a while)' : 'Backup'}>
            <Icon name="Save" />
            <span className="hidden xl:inline">Backup</span>
            {nudgeBackup && <span aria-hidden="true" className="absolute right-1.5 top-2 h-2 w-2 rounded-full bg-accent2" />}
          </button>
          <button
            onClick={() => open('calm')}
            aria-label="Sanctuary: open the Calm Sanctuary"
            className="flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-accent px-4 text-sm font-semibold text-accent-ink hover:opacity-90"
          >
            <Icon name="Sprout" />
            Sanctuary
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0">
        {prayer && (
          <span className="flex items-center gap-1.5 text-xs text-[color:var(--shell-muted)]">
            <Icon name="Moon" size={14} />
            {prayer.name} {countdownLabel(prayer.msLeft)}
          </span>
        )}
        <ClockOutStatus />
        <SyncIndicator />
      </div>
    </header>
  );
}
