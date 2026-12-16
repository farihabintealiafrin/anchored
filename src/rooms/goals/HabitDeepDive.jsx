import { useMemo, useState } from 'react';
import { FoldHeading } from '../../components/ui/Fold.jsx';
import { useSearchParams } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import Card from '../../components/ui/Card.jsx';
import Heatmap from '../../components/ui/Heatmap.jsx';
import Choice from '../../components/ui/Choice.jsx';
import Button from '../../components/ui/Button.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { useHabits, useHabitContext, useToday } from '../../store/useDerived.js';
import { useList } from '../../store/hooks.js';
import { useStore } from '../../store/index.js';
import {
  streaks, completion, heatmapLevels, bestWeekday, bestTimeOfDay, monthlyCompletion, comparedToLastMonth, levelOn,
} from '../../store/selectors/habits.js';
import { shiftKey } from '../../lib/days.js';

const RANGES = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
  { value: 'custom', label: 'Custom' },
];

function Stat({ label, value }) {
  return (
    <div className="rounded-xl bg-surface-2 p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="font-heading text-2xl">{value}</p>
    </div>
  );
}

export default function HabitDeepDive() {
  const habits = useHabits();
  const ctx = useHabitContext();
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const habit = habits.find((h) => h.id === params.get('habit')) || habits[0];
  const [range, setRange] = useState('year');
  const [custom, setCustom] = useState({ from: shiftKey(today, -30), to: today });
  const [note, setNote] = useState('');
  const entries = useList('habitEntry');

  const { from, to } =
    range === 'week' ? { from: shiftKey(today, -6), to: today } : range === 'month' ? { from: shiftKey(today, -29), to: today } : range === 'custom' ? custom : { from: shiftKey(today, -364), to: today };

  const data = useMemo(() => {
    if (!habit) return null;
    return {
      st: streaks(habit, ctx, today),
      comp: completion(habit, ctx, from, to),
      levels: heatmapLevels(habit, ctx, shiftKey(today, -364), today),
      weekday: bestWeekday(habit, ctx, from, to),
      time: bestTimeOfDay(habit, ctx),
      monthly: monthlyCompletion(habit, ctx, Number(today.slice(0, 4)), today).map((m) => ({ ...m, label: m.month.slice(5) })),
      compared: comparedToLastMonth(habit, ctx, today),
    };
  }, [habit, ctx, today, from, to]);

  if (!habit) return <Card>Add a habit first, and its story will show here.</Card>;
  const notes = entries.filter((e) => e.habitId === habit.id && e.note).sort((a, b) => b.date.localeCompare(a.date));

  function saveNote(e) {
    e.preventDefault();
    if (!note.trim()) return;
    const lvl = levelOn(habit, today, ctx);
    useStore.getState().upsertKeyed('habitEntry', `${habit.id}:${today}`, { habitId: habit.id, date: today, level: lvl, note: note.trim() });
    setNote('');
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Habit">
            {(id) => (
              <select id={id} className={`${inputClass} w-64`} value={habit.id} onChange={(e) => setParams({ habit: e.target.value })}>
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.icon} {h.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Choice label="Range" options={RANGES} value={range} onChange={(v) => setRange(v || 'year')} size="sm" />
          {range === 'custom' && (
            <>
              <Field label="From">{(id) => <input id={id} type="date" className={inputClass} value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} />}</Field>
              <Field label="To">{(id) => <input id={id} type="date" className={inputClass} value={custom.to} max={today} onChange={(e) => setCustom({ ...custom, to: e.target.value })} />}</Field>
            </>
          )}
        </div>
        <p className="mt-3 text-sm">{data.compared}</p>
      </Card>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Current rhythm" value={`${data.st.current} ${data.st.unit}${data.st.current === 1 ? '' : 's'}`} />
        <Stat label="Best rhythm" value={`${data.st.best} ${data.st.unit}${data.st.best === 1 ? '' : 's'}`} />
        <Stat label="Showed up" value={`${Math.round(data.comp.pct * 100)}%`} />
        <Stat label="Best weekday" value={data.weekday?.day || '—'} />
        <Stat label="Best time" value={data.time || '—'} />
      </div>
      <Card>
        <FoldHeading wrapClass="">The last year</FoldHeading>
        <div className="mt-3">
          <Heatmap levels={data.levels} color={habit.color} label={`${habit.name} over the last year`} />
        </div>
      </Card>
      <Card>
        <FoldHeading wrapClass="">Month by month</FoldHeading>
        <div className="mt-3 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} />
              <YAxis stroke="var(--muted)" fontSize={12} unit="%" domain={[0, 100]} />
              <Tooltip formatter={(v) => (v == null ? '—' : `${v}%`)} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }} />
              <Bar dataKey="pct" name="Showed up" fill={habit.color || 'var(--accent)'} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card>
        <FoldHeading name="Habit notes" wrapClass="">Notes</FoldHeading>
        <form className="mt-2 flex gap-2" onSubmit={saveNote}>
          <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="A note for today" aria-label="Note for today" />
          <Button type="submit" variant="soft">
            Add
          </Button>
        </form>
        <ul className="mt-3 flex flex-col gap-2">
          {notes.map((n) => (
            <li key={n.id} className="rounded-xl bg-surface-2 p-3 text-sm">
              <span className="text-xs text-muted">{n.date} · </span>
              {n.note}
            </li>
          ))}
          {!notes.length && <li className="text-sm text-muted">No notes yet.</li>}
        </ul>
      </Card>
    </div>
  );
}
