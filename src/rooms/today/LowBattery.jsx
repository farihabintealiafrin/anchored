import Card from '../../components/ui/Card.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useUi } from '../../components/shell/uiStore.js';
import { useDayLog, setDay, useToday } from '../../store/useDerived.js';
import HabitChecklist from './HabitChecklist.jsx';
import SmallLight from '../../components/calm/SmallLight.jsx';

/**
 * Low-Battery (foggy day) mode: one switch on Home and Today. It lives on today's dayLog
 * (`lowBattery`), so it turns itself off tomorrow. While it is on, the dense boards fold away
 * and only the habit floors, one tiny thing (Top 3's first line) and the Sanctuary remain.
 */
export function useLowBattery() {
  const today = useToday();
  return !!useDayLog(today).lowBattery;
}

export function LowBatteryToggle() {
  const today = useToday();
  const on = !!useDayLog(today).lowBattery;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => setDay(today, { lowBattery: !on })}
      className={`inline-flex min-h-11 items-center gap-2 self-start rounded-full px-4 text-sm ${on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink'}`}
    >
      <Icon name={on ? 'BatteryLow' : 'Battery'} size={18} />
      {on ? 'Low-Battery is on · show everything again' : 'Low battery today?'}
    </button>
  );
}

/** The whole page on a foggy day: floors, one tiny thing, and a soft way out. */
export function LowBatteryView() {
  const today = useToday();
  const log = useDayLog(today);
  const { open } = useUi();
  const top = log.top3 || ['', '', ''];
  const done = log.top3Done || [false, false, false];
  const saveTiny = (patch) => {
    const t = [...top];
    const d = [...done];
    if ('text' in patch) t[0] = patch.text;
    if ('done' in patch) d[0] = patch.done;
    setDay(today, { top3: t, top3Done: d });
  };
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h2 className="font-heading text-2xl">A Gentle Day</h2>
        <p className="text-sm text-muted">Everything else is folded away for today. Rest is part of the rhythm.</p>
        <p className="mt-1 text-xs text-muted">This only quiets the page. Your day mode (like Period / Low-Energy) is what changes the schedule; you can use either, or both.</p>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-heading text-2xl">One Tiny Thing</h2>
          <p className="mb-3 text-sm text-muted">Just one. If it happens, today was enough.</p>
          <div className="flex items-center gap-3">
            <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!done[0]} onChange={(e) => saveTiny({ done: e.target.checked })} aria-label="Done: one tiny thing" />
            <input
              className={`min-h-11 flex-1 rounded-xl border border-line bg-surface-2 px-3 ${done[0] ? 'text-muted line-through' : ''}`}
              placeholder="Something small and kind"
              defaultValue={top[0]}
              key={`${today}-tiny-${top[0]}`}
              onBlur={(e) => e.target.value !== top[0] && saveTiny({ text: e.target.value })}
              aria-label="One tiny thing"
            />
          </div>
        </Card>
        <Card>
          <h2 className="font-heading text-2xl">Habit Floors</h2>
          <p className="mb-3 text-sm text-muted">The tiniest version counts fully today.</p>
          <HabitChecklist floors />
        </Card>
      </div>
      <Card>
        <SmallLight />
      </Card>
      <button type="button" onClick={() => open('calm')} className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-surface-2 px-4 text-ink hover:bg-line">
        <Icon name="Sprout" size={20} className="text-accent" /> Open the Calm Sanctuary
      </button>
    </div>
  );
}
