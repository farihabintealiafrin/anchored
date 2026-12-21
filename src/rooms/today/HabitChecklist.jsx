import { useRef } from 'react';
import { format } from 'date-fns';
import { useStore } from '../../store/index.js';
import { useHabits, useHabitContext, useToday, useTodayMode } from '../../store/useDerived.js';
import { isScheduled, isExcused, levelOn, streaks, needsGentleNudge } from '../../store/selectors/habits.js';

export function setHabitLevel(habit, date, level) {
  useStore.getState().upsertKeyed('habitEntry', `${habit.id}:${date}`, {
    habitId: habit.id,
    date,
    level,
    time: level === 'none' ? null : format(new Date(), 'HH:mm'),
  });
}

function HabitRow({ habit, today, ctx, floorsOn }) {
  const level = levelOn(habit, today, ctx);
  const press = useRef(null);
  const longPressed = useRef(false);
  const st = streaks(habit, ctx, today);
  const nudge = needsGentleNudge(habit, ctx, today);
  const tapLevel = floorsOn ? 'floor' : 'full';

  const onDown = () => {
    longPressed.current = false;
    press.current = setTimeout(() => {
      longPressed.current = true;
      setHabitLevel(habit, today, 'floor');
    }, 550);
  };
  const onUp = () => clearTimeout(press.current);
  const onClick = () => {
    if (longPressed.current) return;
    setHabitLevel(habit, today, level === 'none' ? tapLevel : 'none');
  };

  return (
    <li className="flex items-center gap-3 rounded-xl bg-surface-2 px-3 py-2">
      <button
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerLeave={onUp}
        onClick={onClick}
        onContextMenu={(e) => e.preventDefault()}
        aria-pressed={level !== 'none'}
        aria-label={`${habit.name}: ${level === 'full' ? 'done' : level === 'floor' ? 'floor version done' : 'not yet'}. Tap to toggle, hold for the floor version.`}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 text-lg transition"
        style={{
          borderColor: habit.color || 'var(--accent)',
          background: level === 'full' ? habit.color || 'var(--accent)' : level === 'floor' ? `color-mix(in srgb, ${habit.color || 'var(--accent)'} 40%, transparent)` : 'transparent',
          color: level === 'full' ? '#fff' : 'inherit',
        }}
      >
        {level === 'none' ? habit.icon : '✓'}
      </button>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{habit.name}</p>
        <p className="text-xs text-muted">
          {floorsOn || nudge ? `Floor: ${habit.floorVersion || 'the tiniest version'}` : habit.stack?.after ? `After ${habit.stack.after}, I will ${habit.stack.will}` : ''}
        </p>
        {nudge && level === 'none' && <p className="text-xs text-accent">Just the floor version today?</p>}
      </div>
      {level === 'none' && !floorsOn && (
        <button className="min-h-11 rounded-full px-3 text-xs text-muted hover:bg-surface" onClick={() => setHabitLevel(habit, today, 'floor')}>
          Floor
        </button>
      )}
      {st.current > 0 && (
        <span className="text-xs text-muted" title={`Best: ${st.best}`}>
          {st.current} {st.unit}
          {st.current === 1 ? '' : 's'}
        </span>
      )}
    </li>
  );
}

/** Today's habits as quick checks. Hold (or tap "Floor") for the 2-minute version. */
export default function HabitChecklist({ filter, empty, floors = false } = {}) {
  const today = useToday();
  const all = useHabits();
  const habits = filter ? all.filter(filter) : all;
  const ctx = useHabitContext();
  const mode = useTodayMode();
  const floorsOn = floors || !!mode?.floorsOn;
  const shown = habits.filter((h) => isScheduled(h, today) && !isExcused(h, today, ctx));
  const excused = habits.filter((h) => isExcused(h, today, ctx));

  if (!habits.length && empty) return <p className="text-sm text-muted">{empty}</p>;
  if (!habits.length) return <p className="text-muted">No habits yet. Add one in Goals & Habits, and it will appear here.</p>;
  return (
    <div className="flex flex-col gap-2">
      {floorsOn && <p className="text-sm text-muted">Gentle day: every habit is at its floor version, and the floor counts fully.</p>}
      <ul className="flex flex-col gap-2">
        {shown.map((h) => (
          <HabitRow key={h.id} habit={h} today={today} ctx={ctx} floorsOn={floorsOn} />
        ))}
      </ul>
      {excused.length > 0 && <p className="text-sm text-muted">{excused.map((h) => h.name).join(', ')}: resting today, with no effect on your rhythm.</p>}
    </div>
  );
}
