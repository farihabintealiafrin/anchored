import { useMemo } from 'react';
import { format } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import { FoldHeading } from '../../components/ui/Fold.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { useStore } from '../../store/index.js';
import { useCollections, useDayLog, setDay, useToday } from '../../store/useDerived.js';
import { shiftKey, fromKey } from '../../lib/days.js';
import { weekFocus, monthGoals, nextMonthKey, isMonthPlanWindow } from '../../store/selectors/planAhead.js';

/**
 * Tomorrow's Top 3, written tonight. It is tomorrow's own dayLog.top3, so Today shows the very
 * same three in the morning: nothing is copied.
 */
export function PlanTomorrow() {
  const today = useToday();
  const tomorrow = shiftKey(today, 1);
  const log = useDayLog(tomorrow);
  const top = log.top3 || ['', '', ''];
  const save = (i, v) => {
    const next = [...top];
    next[i] = v;
    setDay(tomorrow, { top3: next, top3Done: log.top3Done || [false, false, false] });
  };
  return (
    <Card>
      <FoldHeading wrapClass="" icon="Sunrise" name="plan-tomorrow">
        Tomorrow&apos;s Top 3
      </FoldHeading>
      <p className="mb-3 text-sm text-muted">Set them tonight, and they&apos;ll be waiting on Today in the morning ({format(fromKey(tomorrow), 'EEEE d MMM')}).</p>
      <ol className="flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <li key={i}>
            <input
              className={inputClass}
              placeholder={['The one that matters most', 'Something for growth', 'Something kind'][i]}
              defaultValue={top[i]}
              key={`${tomorrow}-${i}-${top[i]}`}
              onBlur={(e) => e.target.value !== (top[i] || '') && save(i, e.target.value)}
              aria-label={`Tomorrow's top ${i + 1}`}
            />
          </li>
        ))}
      </ol>
    </Card>
  );
}

/** "This week" and "This month": what she set at the last weekly reset and month plan. Read only. */
export function FocusStrip() {
  const collections = useCollections();
  const today = useToday();
  const week = useMemo(() => weekFocus(collections, today), [collections, today]);
  const month = useMemo(() => monthGoals(collections, today.slice(0, 7)), [collections, today]);
  if (!week.length && !month.length) return null;
  return (
    <Card>
      <div className="grid gap-3 md:grid-cols-2">
        {week.length > 0 && (
          <div>
            <p className="text-xs uppercase tracking-widest text-muted">This week</p>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {week.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        )}
        {month.length > 0 && (
          <div>
            <p className="text-xs uppercase tracking-widest text-muted">This month</p>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {month.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
}

/** Next month's main goals, in the last three days of the month. Saved on next month's own record. */
export default function MonthPlan({ always = false }) {
  const today = useToday();
  const collections = useCollections();
  const next = nextMonthKey(today.slice(0, 7));
  const rec = Object.values(collections.monthlyReflection || {}).find((r) => r.month === next && !r.deletedAt) || {};
  if (!always && !isMonthPlanWindow(today)) return null;
  const goals = rec.goals || ['', '', ''];
  const save = (i, v) => {
    const g = [...goals];
    g[i] = v;
    useStore.getState().upsertKeyed('monthlyReflection', next, { month: next, ...rec, goals: g });
  };
  return (
    <Card>
      <FoldHeading wrapClass="" icon="CalendarDays" name="plan-month">
        Next Month&apos;s Main Goals
      </FoldHeading>
      <p className="mb-3 text-sm text-muted">The month is nearly done. What matters most in {format(fromKey(`${next}-01`), 'MMMM')}? Three is plenty.</p>
      <div className="grid gap-2 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <input
            key={`${next}-${i}-${goals[i]}`}
            className={inputClass}
            defaultValue={goals[i]}
            aria-label={`Goal ${i + 1} for next month`}
            onBlur={(e) => e.target.value !== (goals[i] || '') && save(i, e.target.value)}
          />
        ))}
      </div>
    </Card>
  );
}
