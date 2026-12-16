import { FoldHeading } from '../../components/ui/Fold.jsx';
import { useState } from 'react';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Choice from '../../components/ui/Choice.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { useList } from '../../store/hooks.js';
import { useHabits } from '../../store/useDerived.js';
import { useFocus } from '../../components/shell/focusStore.js';

/** Start a focus timer linked to a task or habit, so its minutes log to the right place. */
export default function FocusCard() {
  const tasks = useList('task').filter((t) => !t.done && t.list !== 'parking');
  const habits = useHabits();
  const courses = useList('course').filter((c) => c.status === 'active');
  const books = useList('book').filter((b) => b.shelf === 'reading' && b.title);
  const running = useFocus((s) => s.running);
  const [link, setLink] = useState('');
  const [minutes, setMinutes] = useState(25);

  function start() {
    const [kind, id] = link.split(':');
    if (kind === 'quran') return useFocus.getState().start({ minutes, link: { kind: 'quran', label: 'Quran' } });
    if (kind === 'course' || kind === 'book') {
      const item = (kind === 'course' ? courses : books).find((x) => x.id === id);
      return useFocus.getState().start({ minutes, link: { kind, id, label: item?.title || kind } });
    }
    const label = kind === 'task' ? tasks.find((t) => t.id === id)?.title : kind === 'habit' ? habits.find((h) => h.id === id)?.name : 'Focus';
    useFocus.getState().start({ minutes, link: kind ? { kind, id, label } : { kind: 'other', label: 'Focus' } });
  }

  return (
    <Card>
      <FoldHeading wrapClass="">Focus timer</FoldHeading>
      <p className="mb-3 text-sm text-muted">Minutes go to the task, habit, course, book or Quran log you choose.</p>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="For">
          {(id) => (
            <select id={id} className={`${inputClass} max-w-64`} value={link} onChange={(e) => setLink(e.target.value)}>
              <option value="">Just focus</option>
              <option value="quran">Quran (minutes go to your Quran log)</option>
              <optgroup label="Tasks">
                {tasks.map((t) => (
                  <option key={t.id} value={`task:${t.id}`}>
                    {t.title}
                  </option>
                ))}
              </optgroup>
              {courses.length > 0 && (
                <optgroup label="Courses">
                  {courses.map((c) => (
                    <option key={c.id} value={`course:${c.id}`}>
                      {c.title}
                    </option>
                  ))}
                </optgroup>
              )}
              {books.length > 0 && (
                <optgroup label="Books">
                  {books.map((b) => (
                    <option key={b.id} value={`book:${b.id}`}>
                      {b.title}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Habits">
                {habits.map((h) => (
                  <option key={h.id} value={`habit:${h.id}`}>
                    {h.name}
                  </option>
                ))}
              </optgroup>
            </select>
          )}
        </Field>
        <Choice label="Minutes" options={[25, 50]} value={minutes} onChange={(v) => setMinutes(v || 25)} size="sm" />
        <Button onClick={start} disabled={!!running}>
          {running ? 'Running…' : 'Start'}
        </Button>
      </div>
    </Card>
  );
}
