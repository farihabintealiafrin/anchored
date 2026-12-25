import { useMemo, useState } from 'react';
import { FoldHeading } from '../../components/ui/Fold.jsx';
import { Link } from 'react-router-dom';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import SortableList from '../../components/ui/SortableList.jsx';
import HabitEditor from './HabitEditor.jsx';
import { useStore } from '../../store/index.js';
import { useCollections, useHabitContext, useHabits, useToday } from '../../store/useDerived.js';
import { levelOn, streaks, isExcused, isScheduled } from '../../store/selectors/habits.js';
import { correlations } from '../../store/selectors/reviews.js';
import { setHabitLevel } from '../today/HabitChecklist.jsx';
import { rangeKeys, shiftKey, WEEKDAYS_SHORT, weekdayOf } from '../../lib/days.js';
import { useList } from '../../store/hooks.js';

const NEXT = { none: 'full', full: 'floor', floor: 'none' };

export default function HabitsPage() {
  const habits = useHabits();
  const archived = useList('habit').filter((h) => h.archived);
  const ctx = useHabitContext();
  const today = useToday();
  const collections = useCollections();
  const days = rangeKeys(shiftKey(today, -6), today);
  const [editing, setEditing] = useState(null);
  const curious = useMemo(() => correlations(collections, today), [collections, today]);

  const reorder = (list) => list.forEach((h, i) => h.order !== i && useStore.getState().update('habit', h.id, { order: i }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-3xl text-[color:var(--shell-text)]">Habits</h2>
        <Button onClick={() => setEditing({})}>+ New habit</Button>
      </div>
      <Card>
        <p className="mb-3 text-sm text-muted">The last seven days. Tap a square: done → floor → clear. Floor days count fully.</p>
        <SortableList
          label="Habits"
          items={habits}
          onReorder={reorder}
          renderItem={(h) => {
            const st = streaks(h, ctx, today);
            return (
              <div className="py-1">
                <button className="min-h-11 w-full min-w-0 text-left" onClick={() => setEditing(h)}>
                  <span className="font-semibold">
                    {h.icon} {h.name}
                  </span>
                  <span className="block text-xs text-muted">
                    {st.current} {st.unit}
                    {st.current === 1 ? '' : 's'} now · best {st.best}
                    {h.stack?.after ? ` · after ${h.stack.after}, ${h.stack.will}` : ''}
                  </span>
                </button>
              </div>
            );
          }}
          renderBelow={(h) => (
            <div className="flex flex-wrap items-center gap-x-2">
              <div className="flex w-full max-w-sm gap-1 sm:w-auto">
                {days.map((d) => {
                  const lvl = isExcused(h, d, ctx) ? 'excused' : !isScheduled(h, d) ? 'rest' : levelOn(h, d, ctx);
                  return (
                    <button
                      key={d}
                      disabled={lvl === 'excused' || lvl === 'rest'}
                      onClick={() => setHabitLevel(h, d, NEXT[lvl] || 'full')}
                      className="flex h-11 min-w-0 flex-1 flex-col items-center sm:w-11 sm:flex-none justify-center rounded-lg text-[10px]"
                      style={{
                        background: lvl === 'full' ? h.color || 'var(--accent)' : lvl === 'floor' ? `color-mix(in srgb, ${h.color || 'var(--accent)'} 40%, transparent)` : 'var(--surface)',
                        color: lvl === 'full' ? (h.color ? '#fff' : 'var(--accent-ink)') : lvl === 'floor' ? 'var(--text)' : 'var(--muted)',
                      }}
                      aria-label={`${h.name}, ${d}: ${lvl}`}
                    >
                      {WEEKDAYS_SHORT[weekdayOf(d)][0]}
                    </button>
                  );
                })}
              </div>
              <Link to={`/goals/deep-dive?habit=${h.id}`} className="min-h-11 px-2 py-3 text-sm text-accent">
                Deep dive →
              </Link>
            </div>
          )}
        />
        {!habits.length && <p className="text-muted">No habits yet. Start with one tiny one.</p>}
      </Card>
      <Card>
        <FoldHeading wrapClass="">Little patterns</FoldHeading>
        {curious.length ? (
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
            {curious.map((c) => (
              <li key={c.text}>{c.text}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-muted">Patterns appear here once there are a few weeks of check-ins. They're curiosities, never verdicts.</p>
        )}
      </Card>
      {archived.length > 0 && (
        <Card>
          <h2 className="font-heading text-xl">Resting Habits</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {archived.map((h) => (
              <li key={h.id}>
                <Button variant="soft" onClick={() => setEditing(h)}>
                  {h.icon} {h.name}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {editing && <HabitEditor habit={editing.id ? editing : undefined} onClose={() => setEditing(null)} />}
    </div>
  );
}
