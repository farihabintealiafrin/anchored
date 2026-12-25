import { useMemo, useState } from 'react';
import { format, addMonths, startOfYear } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import ProgressRing from '../../components/ui/ProgressRing.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { useStore } from '../../store/index.js';
import { useList } from '../../store/hooks.js';
import { useCollections, useHabitContext, useHabits, useToday } from '../../store/useDerived.js';
import { goalProgress, PROGRESS_MODES } from '../../store/selectors/goals.js';
import { GOAL_AREAS } from '../../data/seed/goals.js';
import { weekStartKey } from '../../lib/days.js';

export function GoalEditor({ goal, onClose }) {
  const habits = useHabits();
  const [v, setV] = useState({ title: '', area: GOAL_AREAS[0], why: '', target: '', progressMode: 'manual', habitIds: [], year: new Date().getFullYear(), ...goal });
  function save(e) {
    e.preventDefault();
    const s = useStore.getState();
    const fields = { title: v.title.trim(), area: v.area, why: v.why, target: v.target, progressMode: v.progressMode, habitIds: v.habitIds, year: Number(v.year), editMe: false };
    if (v.id) s.update('goal', v.id, fields);
    else s.add('goal', { ...fields, manualProgress: 0 });
    onClose();
  }
  return (
    <Modal open onClose={onClose} title={v.id ? 'Edit goal' : 'New goal'}>
      <form className="flex flex-col gap-3" onSubmit={save}>
        <Field label="Goal">{(id) => <input id={id} required className={inputClass} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />}</Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Life area">
            {(id) => (
              <select id={id} className={inputClass} value={v.area} onChange={(e) => setV({ ...v, area: e.target.value })}>
                {GOAL_AREAS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Year">{(id) => <input id={id} type="number" className={inputClass} value={v.year} onChange={(e) => setV({ ...v, year: e.target.value })} />}</Field>
        </div>
        <Field label="Why it matters">{(id) => <textarea id={id} rows={2} className={inputClass} value={v.why} onChange={(e) => setV({ ...v, why: e.target.value })} />}</Field>
        <Field label="Target (optional)" hint="e.g. 12 books, or 'IELTS 8.0'">
          {(id) => <input id={id} className={inputClass} value={v.target} onChange={(e) => setV({ ...v, target: e.target.value })} />}
        </Field>
        <Field label="Progress comes from">
          {(id) => (
            <select id={id} className={inputClass} value={v.progressMode} onChange={(e) => setV({ ...v, progressMode: e.target.value })}>
              {PROGRESS_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        {v.progressMode === 'habits' && (
          <fieldset>
            <legend className="text-sm font-semibold">Linked habits</legend>
            {habits.map((h) => (
              <label key={h.id} className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={v.habitIds.includes(h.id)}
                  onChange={(e) => setV({ ...v, habitIds: e.target.checked ? [...v.habitIds, h.id] : v.habitIds.filter((x) => x !== h.id) })}
                />
                {h.icon} {h.name}
              </label>
            ))}
          </fieldset>
        )}
        <Button type="submit">Save</Button>
      </form>
    </Modal>
  );
}

function ChangeLogForm({ goalId, onDone }) {
  const [v, setV] = useState({ whatChanged: '', why: '', feeling: '' });
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        useStore.getState().add('goalChangeLog', { ...v, goalId: goalId || null, date: format(new Date(), 'yyyy-MM-dd') });
        onDone?.();
        setV({ whatChanged: '', why: '', feeling: '' });
      }}
    >
      <p className="text-sm text-muted">Changing course is part of growing. Nothing here is a failure.</p>
      <Field label="What changed?">{(id) => <input id={id} required className={inputClass} value={v.whatChanged} onChange={(e) => setV({ ...v, whatChanged: e.target.value })} />}</Field>
      <Field label="Why?">{(id) => <input id={id} className={inputClass} value={v.why} onChange={(e) => setV({ ...v, why: e.target.value })} />}</Field>
      <Field label="How do I feel about it?">{(id) => <input id={id} className={inputClass} value={v.feeling} onChange={(e) => setV({ ...v, feeling: e.target.value })} />}</Field>
      <Button type="submit" variant="soft">
        Note it
      </Button>
    </form>
  );
}
export { ChangeLogForm };

/** Year → month → week breakdown: monthly milestones, each with weekly steps. */
function Breakdown({ goal }) {
  const milestones = useList('milestone').filter((m) => m.goalId === goal.id);
  const today = useToday();
  const [newText, setNewText] = useState({});
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => format(addMonths(startOfYear(new Date(goal.year || new Date().getFullYear(), 0, 1)), i), 'yyyy-MM')), [goal.year]);
  const s = useStore.getState();
  const add = (level, period, parentId = null) => {
    const title = (newText[period] || '').trim();
    if (!title) return;
    s.add('milestone', { goalId: goal.id, level, period, parentId, title, done: false });
    setNewText({ ...newText, [period]: '' });
  };
  const thisMonth = today.slice(0, 7);
  return (
    <div className="flex flex-col gap-2">
      {months.map((m) => {
        const ms = milestones.filter((x) => x.level === 'month' && x.period === m);
        return (
          <details key={m} open={m === thisMonth} className="rounded-xl bg-surface-2 px-3 py-2">
            <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">
              {format(new Date(`${m}-01T00:00:00`), 'MMMM')} {ms.length ? `· ${ms.filter((x) => x.done).length}/${ms.length}` : ''}
            </summary>
            {(
              <ul className="mt-2 flex flex-col gap-1">
                {ms.map((x) => (
                  <li key={x.id}>
                    <label className="flex min-h-11 items-center gap-2">
                      <input type="checkbox" checked={!!x.done} onChange={(e) => s.update('milestone', x.id, { done: e.target.checked })} />
                      <span className={x.done ? 'text-muted line-through' : ''}>{x.title}</span>
                    </label>
                    <ul className="ml-6 flex flex-col">
                      {milestones
                        .filter((w) => w.parentId === x.id)
                        .map((w) => (
                          <li key={w.id}>
                            <label className="flex min-h-11 items-center gap-2 text-sm">
                              <input type="checkbox" checked={!!w.done} onChange={(e) => s.update('milestone', w.id, { done: e.target.checked })} />
                              <span className={w.done ? 'text-muted line-through' : ''}>
                                <span className="text-xs text-muted">week of {w.period} · </span>
                                {w.title}
                              </span>
                            </label>
                          </li>
                        ))}
                      <li className="flex gap-1">
                        <input
                          className="min-h-11 flex-1 rounded-lg bg-surface px-2 text-sm"
                          placeholder="Add a weekly step"
                          value={newText[x.id] || ''}
                          onChange={(e) => setNewText({ ...newText, [x.id]: e.target.value })}
                          aria-label="Add a weekly step"
                        />
                        <button
                          className="min-h-11 px-2 text-sm text-accent"
                          onClick={() => {
                            const title = (newText[x.id] || '').trim();
                            if (!title) return;
                            const wk = weekStartKey(m === thisMonth ? today : `${m}-01`);
                            s.add('milestone', { goalId: goal.id, level: 'week', period: wk, parentId: x.id, title, done: false });
                            setNewText({ ...newText, [x.id]: '' });
                          }}
                        >
                          Add
                        </button>
                      </li>
                    </ul>
                  </li>
                ))}
                <li className="flex gap-1">
                  <input
                    className="min-h-11 flex-1 rounded-lg bg-surface px-2 text-sm"
                    placeholder="Add a milestone for this month"
                    value={newText[m] || ''}
                    onChange={(e) => setNewText({ ...newText, [m]: e.target.value })}
                    aria-label={`Add a milestone for ${m}`}
                  />
                  <button className="min-h-11 px-2 text-sm text-accent" onClick={() => add('month', m)}>
                    Add
                  </button>
                </li>
              </ul>
            )}
          </details>
        );
      })}
    </div>
  );
}

/**
 * "I set it myself" progress: she drags to show how far along the goal feels. It moves freely
 * while she drags and saves once when she lets go, so one gesture is one change.
 */
export function ProgressSlider({ goal }) {
  const saved = goal.manualProgress || 0;
  const [v, setV] = useState(saved);
  const [prev, setPrev] = useState(saved);
  if (prev !== saved) {
    setPrev(saved);
    setV(saved);
  }
  const commit = () => v !== saved && useStore.getState().update('goal', goal.id, { manualProgress: v });
  const id = `progress-${goal.id}`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="flex items-center justify-between text-sm">
        <span className="text-muted">How far along does it feel?</span>
        <span className="font-semibold">{v}%</span>
      </label>
      <input
        id={id}
        type="range"
        min="0"
        max="100"
        step="5"
        value={v}
        onChange={(e) => setV(Number(e.target.value))}
        onPointerUp={commit}
        onKeyUp={commit}
        onBlur={commit}
        aria-valuetext={`${v}%`}
        className="accent-[var(--accent)]"
      />
      <p className="text-xs text-muted">Or let it fill itself in: Edit → "Progress comes from" its monthly steps or linked habits.</p>
    </div>
  );
}

export default function GoalCard({ goal }) {
  const collections = useCollections();
  const ctx = useHabitContext();
  const today = useToday();
  const p = goalProgress(goal, collections, today, ctx);
  const changes = useList('goalChangeLog').filter((c) => c.goalId === goal.id);
  const [editing, setEditing] = useState(false);
  const [panel, setPanel] = useState(null);
  const s = useStore.getState();

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <ProgressRing value={p} size={56} label={`${Math.round(p * 100)}% progress`} />
        <div className="min-w-0 flex-1">
          <p className="font-heading text-xl leading-snug">{goal.title}</p>
          {goal.why && <p className="text-sm text-muted">{goal.why}</p>}
          <p className="text-xs text-muted">
            {Math.round(p * 100)}% · {PROGRESS_MODES.find((m) => m.id === (goal.progressMode || 'manual'))?.label}
            {goal.target ? ` · target: ${goal.target}` : ''}
          </p>
        </div>
      </div>
      {(goal.progressMode || 'manual') === 'manual' && <ProgressSlider goal={goal} />}
      <div className="flex flex-wrap gap-1">
        <Button variant="quiet" onClick={() => setPanel(panel === 'breakdown' ? null : 'breakdown')}>
          Months & weeks
        </Button>
        <Button variant="quiet" onClick={() => setPanel(panel === 'changes' ? null : 'changes')}>
          What changed ({changes.length})
        </Button>
        <Button variant="quiet" onClick={() => setEditing(true)}>
          Edit
        </Button>
        <Button variant="quiet" onClick={() => s.remove('goal', goal.id, { label: 'Goal removed' })}>
          Remove
        </Button>
      </div>
      {panel === 'breakdown' && <Breakdown goal={goal} />}
      {panel === 'changes' && (
        <div className="flex flex-col gap-3">
          <ChangeLogForm goalId={goal.id} />
          {changes
            .slice()
            .reverse()
            .map((c) => (
              <div key={c.id} className="rounded-xl bg-surface-2 p-3 text-sm">
                <p className="text-xs text-muted">{c.date}</p>
                <p>
                  <strong>{c.whatChanged}</strong>
                </p>
                {c.why && <p>Why: {c.why}</p>}
                {c.feeling && <p>Feeling: {c.feeling}</p>}
              </div>
            ))}
        </div>
      )}
      {editing && <GoalEditor goal={goal} onClose={() => setEditing(false)} />}
    </Card>
  );
}
