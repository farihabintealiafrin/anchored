import { useSettings } from '../../store/hooks.js';
import { useStore } from '../../store/index.js';
import { useNow } from '../../hooks/useNow.js';
import { useNextPrayer } from '../../hooks/useNextPrayer.js';
import { greeting, gregorianLabel, countdownLabel, daysAgo, minutesUntil } from '../../lib/dates.js';
import { hijriLabel } from '../../lib/hijri.js';
import { THEMES } from '../../themes/themes.js';
import { BACKUP_REMINDER_DAYS } from '../../config/app.js';
import { useUi } from './uiStore.js';
import { ClockOutStatus } from './ClockOut.jsx';
import SyncIndicator from './SyncIndicator.jsx';

export default function TopBar() {
  const settings = useSettings();
  const now = useNow();
  const prayer = useNextPrayer(settings.prayer);
  const lastBackupAt = useStore((s) => s.lastBackupAt);
  const { open } = useUi();
  const clockedOut = minutesUntil(settings.clockOutTime, now) <= 0;
  const backupDays = daysAgo(lastBackupAt, now);
  const nudgeBackup = backupDays === null || backupDays >= BACKUP_REMINDER_DAYS;

  function setTheme(id) {
    useStore.getState().setSingleton('settings', { defaultTheme: id });
  }

  return (
    <header className="flex flex-col gap-3 px-4 pt-4 md:px-8 md:pt-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-heading text-2xl leading-tight text-[color:var(--shell-text)] md:text-3xl">
            {greeting(settings.name, now, { clockedOut })}
          </p>
          <p className="text-sm text-[color:var(--shell-muted)]">
            {gregorianLabel(now)} · <span lang="en">{hijriLabel(now)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <button
            onClick={() => open('palette')}
            className="min-h-11 rounded-full px-3 text-sm text-[color:var(--shell-text)] hover:bg-white/10"
            aria-label="Search and commands (Ctrl or Command + K)"
          >
            🔍 <span className="hidden lg:inline">Search</span> <kbd className="hidden text-xs opacity-70 lg:inline">⌘K</kbd>
          </button>
          <label className="sr-only" htmlFor="theme-switch">
            Theme
          </label>
          <select
            id="theme-switch"
            value={settings.defaultTheme}
            onChange={(e) => setTheme(e.target.value)}
            className="min-h-11 max-w-28 rounded-full sm:max-w-44 border border-white/20 bg-transparent px-3 text-sm text-[color:var(--shell-text)]"
          >
            {Object.entries(THEMES).map(([id, t]) => (
              <option key={id} value={id} className="text-black">
                {t.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => open('backup')}
            className="relative min-h-11 rounded-full px-3 text-sm text-[color:var(--shell-text)] hover:bg-white/10"
            aria-label={nudgeBackup ? 'Backup (it has been a while)' : 'Backup'}
          >
            💾 <span className="hidden lg:inline">Backup</span>
            {nudgeBackup && <span aria-hidden="true" className="absolute right-1 top-2 h-2 w-2 rounded-full bg-accent2" />}
          </button>
          <button onClick={() => open('calm')} className="min-h-11 rounded-full bg-[#8faa8c] px-4 text-sm font-semibold text-[#1f2a24] hover:opacity-90">
            🌿 Calm
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {prayer && (
          <span className="text-xs text-[color:var(--shell-muted)]">
            🕌 {prayer.name} {countdownLabel(prayer.msLeft)}
          </span>
        )}
        <ClockOutStatus />
        <SyncIndicator />
      </div>
    </header>
  );
}
