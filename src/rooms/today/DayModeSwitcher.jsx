import { useModes, useDayLog, setDay, useToday } from '../../store/useDerived.js';
import { useStore } from '../../store/index.js';
import { useSettings } from '../../store/hooks.js';
import { fastTypeFor } from '../../store/selectors/faith.js';

export default function DayModeSwitcher() {
  const today = useToday();
  const log = useDayLog(today);
  const modes = useModes();
  const settings = useSettings();

  function choose(mode) {
    setDay(today, { mode: mode.key });
    const s = useStore.getState();
    const fast = Object.values(s.collections.fastLog || {}).find((f) => f.date === today && !f.deletedAt);
    if (mode.logsFast) {
      // One fast per day: the fast log is keyed by date, so choosing again never doubles it.
      if (!fast) s.upsertKeyed('fastLog', today, { date: today, type: fastTypeFor(today, settings.hijriOffset, settings.ramadanMode), kept: true, fromDayMode: true });
    } else if (fast?.fromDayMode) {
      s.remove('fastLog', fast.id, { silent: true });
    }
  }

  return (
    <div role="radiogroup" aria-label="Today's mode" className="-mx-1 flex gap-2 overflow-x-auto pb-1">
      {modes.map((m) => {
        const on = log.mode === m.key;
        return (
          <button
            key={m.id}
            role="radio"
            aria-checked={on}
            onClick={() => choose(m)}
            className={`min-h-11 shrink-0 rounded-full border px-4 py-2 text-sm transition ${on ? 'border-transparent bg-accent text-accent-ink' : 'border-line bg-surface text-ink hover:bg-surface-2'}`}
          >
            <span aria-hidden="true">{m.icon}</span> {m.name}
          </button>
        );
      })}
    </div>
  );
}
