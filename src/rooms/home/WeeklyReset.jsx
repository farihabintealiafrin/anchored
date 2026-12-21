import Card from '../../components/ui/Card.jsx';
import { FoldHeading } from '../../components/ui/Fold.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { useStore } from '../../store/index.js';
import { useList } from '../../store/hooks.js';
import { useToday } from '../../store/useDerived.js';
import { weekStartKey, fromKey } from '../../lib/days.js';

/** Friday, Saturday and Sunday: the reset shows itself. Other days it stays in Goals → Reviews. */
export const isResetDay = (dateKey) => [5, 6, 0].includes(fromKey(dateKey).getDay());

/**
 * The 2-Minute Weekly Reset: three boxes on Home at the end of the week. It writes into the same
 * weeklyReview record as Goals → Reviews (`finished`, `stuck`, `nextTop3`), so nothing is kept twice.
 */
export default function WeeklyReset({ always = false }) {
  const today = useToday();
  const week = weekStartKey(today);
  const saved = useList('weeklyReview').find((r) => r.weekStart === week) || {};
  if (!always && !isResetDay(today)) return null;
  const save = (patch) => useStore.getState().upsertKeyed('weeklyReview', week, { weekStart: week, ...saved, ...patch });
  const top = saved.nextTop3 || ['', '', ''];
  const blur = (key) => (e) => e.target.value !== (saved[key] || '') && save({ [key]: e.target.value });
  return (
    <Card>
      <FoldHeading wrapClass="" icon="CalendarCheck2">2-Minute Weekly Reset</FoldHeading>
      <p className="mb-3 text-sm text-muted">Three small boxes. Short answers are plenty. The fuller review lives in Goals → Reviews.</p>
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="3 things I actually finished">
          {(id) => <textarea id={id} rows={3} className={inputClass} placeholder={'One per line'} defaultValue={saved.finished || ''} key={`${week}-finished-${saved.finished || ''}`} onBlur={blur('finished')} />}
        </Field>
        <Field label="1 thing that felt stuck">
          {(id) => <textarea id={id} rows={3} className={inputClass} defaultValue={saved.stuck || ''} key={`${week}-stuck-${saved.stuck || ''}`} onBlur={blur('stuck')} />}
        </Field>
        <div className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Top 3 for next week</span>
          {[0, 1, 2].map((i) => (
            <input
              key={`${week}-${i}-${top[i]}`}
              className={inputClass}
              defaultValue={top[i]}
              aria-label={`Next week's top ${i + 1}`}
              onBlur={(e) => {
                if (e.target.value === (top[i] || '')) return;
                const next = [...top];
                next[i] = e.target.value;
                save({ nextTop3: next });
              }}
            />
          ))}
        </div>
      </div>
    </Card>
  );
}
