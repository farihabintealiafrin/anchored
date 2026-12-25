import { useMemo, useState } from 'react';
import { FoldHeading } from '../../components/ui/Fold.jsx';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Choice from '../../components/ui/Choice.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { useHabits, useHabitContext, useToday } from '../../store/useDerived.js';
import { useList } from '../../store/hooks.js';
import { useStore } from '../../store/index.js';
import { compoundingSeries } from '../../store/selectors/habits.js';
import { shiftKey } from '../../lib/days.js';

function Identity() {
  const items = useList('identityStatement');
  const habits = useHabits();
  const [text, setText] = useState('');
  const s = useStore.getState();
  return (
    <Card>
      <FoldHeading wrapClass="">I am someone who…</FoldHeading>
      <p className="mb-3 text-sm text-muted">Every check-in is a vote for the person you're becoming.</p>
      <ul className="grid gap-3 md:grid-cols-2">
        {items.map((i) => (
          <li key={i.id} className="rounded-xl bg-surface-2 p-3">
            <p className="font-heading text-xl">{i.text}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {habits.map((h) => {
                const on = (i.habitIds || []).includes(h.id);
                return (
                  <button
                    key={h.id}
                    aria-pressed={on}
                    onClick={() => s.update('identityStatement', i.id, { habitIds: on ? i.habitIds.filter((x) => x !== h.id) : [...(i.habitIds || []), h.id] })}
                    className={`min-h-11 rounded-full px-3 text-xs ${on ? 'bg-accent text-accent-ink' : 'bg-surface text-muted'}`}
                  >
                    {h.icon} {h.name}
                  </button>
                );
              })}
            </div>
            <button className="mt-1 min-h-11 text-xs text-muted" onClick={() => s.remove('identityStatement', i.id, { label: 'Removed' })}>
              Remove
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          s.add('identityStatement', { text: text.trim(), habitIds: [] });
          setText('');
        }}
      >
        <input className={inputClass} value={text} onChange={(e) => setText(e.target.value)} placeholder="I am someone who…" aria-label="New identity statement" />
        <Button type="submit" variant="soft">
          Add
        </Button>
      </form>
    </Card>
  );
}

export default function AtomicHabits() {
  const habits = useHabits();
  const ctx = useHabitContext();
  const today = useToday();
  const [days, setDays] = useState(90);
  const series = useMemo(() => compoundingSeries(habits, ctx, shiftKey(today, -(days - 1)), today), [habits, ctx, today, days]);
  const last = series.at(-1);
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <FoldHeading wrapClass="">The 1% compounding</FoldHeading>
        <p className="font-heading text-4xl text-accent">1.01³⁶⁵ ≈ 37.78×</p>
        <p className="mt-1 text-sm text-muted">One percent better each day adds up. Your own line follows your real check-ins: rest days and excused days leave it steady.</p>
        <div className="mt-3">
          <Choice label="Days" options={[30, 90, 180, 365]} value={days} onChange={(v) => setDays(v || 90)} size="sm" />
        </div>
        <div className="mt-3 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="day" stroke="var(--muted)" fontSize={12} />
              <YAxis stroke="var(--muted)" fontSize={12} />
              <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }} />
              <Legend formatter={(name) => <span style={{ color: 'var(--text)' }}>{name}</span>} />
              <Line type="monotone" dataKey="better" name="1% better daily" stroke="var(--accent)" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="worse" name="1% worse daily" stroke="var(--muted)" dot={false} strokeDasharray="4 4" />
              <Line type="monotone" dataKey="mine" name="My consistency" stroke="var(--accent-2)" dot={false} strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        {last && <p className="mt-2 text-sm">Over these {days} days, your consistency multiplied you by {last.mine.toFixed(2)}×.</p>}
      </Card>
      <Identity />
      <Card>
        <FoldHeading wrapClass="">The four laws</FoldHeading>
        <ul className="mt-2 grid gap-2 md:grid-cols-2">
          <li className="rounded-xl bg-surface-2 p-3"><strong>Make it obvious</strong>: a clear cue (“After Fajr, I will…”).</li>
          <li className="rounded-xl bg-surface-2 p-3"><strong>Make it attractive</strong>: bundle it with something you love.</li>
          <li className="rounded-xl bg-surface-2 p-3"><strong>Make it easy</strong>: the 2-minute floor version.</li>
          <li className="rounded-xl bg-surface-2 p-3"><strong>Make it satisfying</strong>: a tiny reward, and watching your squares fill.</li>
        </ul>
        <p className="mt-2 text-sm text-muted">Each habit's editor has these four as a checklist. Never miss twice: after one missed day, Today gently offers the floor version.</p>
      </Card>
    </div>
  );
}
