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
  const running = useFocus((s) => s.running);
  const [link, setLink] = useState('');
  const [minutes, setMinutes] = useState(25);

  function start() {
    const [kind, id] = link.split(':');
    if (kind === 'quran') return useFocus.getState().start({ minutes, link: { kind: 'quran', label: 'Quran' } });
    const label = kind === 'task' ? tasks.find((t) => t.id === id)?.title : kind === 'habit' ? habits.find((h) => h.id === id)?.name : 'Focus';
    useFocus.getState().start({ minutes, link: kind ? { kind, id, label } : { kind: 'other', label: 'Focus' } });
  }

  return (
    <Card>
      <h2 className="font-heading text-2xl">Focus timer</h2>
      <p className="mb-3 text-sm text-muted">Courses and books join this list when their rooms open.</p>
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
