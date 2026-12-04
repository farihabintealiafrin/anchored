import Card from '../../components/ui/Card.jsx';
import { useDayLog, setDay, useToday } from '../../store/useDerived.js';

export default function TopThree() {
  const today = useToday();
  const log = useDayLog(today);
  const top = log.top3 || ['', '', ''];
  const done = log.top3Done || [false, false, false];
  const save = (i, patch) => {
    const t = [...top];
    const d = [...done];
    if ('text' in patch) t[i] = patch.text;
    if ('done' in patch) d[i] = patch.done;
    setDay(today, { top3: t, top3Done: d });
  };
  return (
    <Card>
      <h2 className="font-heading text-2xl">Today's Top 3</h2>
      <p className="mb-3 text-sm text-muted">Three things. If only these happen, today was enough.</p>
      <ol className="flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <li key={i} className="flex items-center gap-3">
            <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!done[i]} onChange={(e) => save(i, { done: e.target.checked })} aria-label={`Done: top ${i + 1}`} />
            <input
              className={`min-h-11 flex-1 rounded-xl border border-line bg-surface-2 px-3 ${done[i] ? 'text-muted line-through' : ''}`}
              placeholder={['The one that matters most', 'Something for growth', 'Something kind'][i]}
              defaultValue={top[i]}
              key={`${today}-${i}-${top[i]}`}
              onBlur={(e) => e.target.value !== top[i] && save(i, { text: e.target.value })}
              aria-label={`Top ${i + 1}`}
            />
          </li>
        ))}
      </ol>
    </Card>
  );
}
