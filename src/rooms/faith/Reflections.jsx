import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useList } from '../../store/hooks.js';
import { useStore } from '../../store/index.js';
import { fromKey } from '../../lib/days.js';
import { useFaith, SectionTitle, chipClass } from './shared.jsx';

export const REFLECTION_KINDS = [
  { value: 'lesson', label: 'A lesson' },
  { value: 'khutbah', label: 'Khutbah notes' },
  { value: 'moved', label: 'Something that moved me' },
];
const kindLabel = (k) => REFLECTION_KINDS.find((x) => x.value === k)?.label || 'Reflection';

function Form({ initial, onDone }) {
  const [d, setD] = useState(initial);
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }));
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.text.trim() && !d.title.trim()) return;
        const rec = { date: d.date, kind: d.kind, title: d.title.trim(), text: d.text.trim() };
        if (initial.id) useStore.getState().update('islamicReflection', initial.id, rec);
        else useStore.getState().add('islamicReflection', rec);
        onDone();
      }}
    >
      <div className="flex flex-wrap gap-1" role="group" aria-label="Kind">
        {REFLECTION_KINDS.map((k) => (
          <button key={k.value} type="button" aria-pressed={d.kind === k.value} onClick={() => set('kind', k.value)} className={chipClass(d.kind === k.value)}>
            {k.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <Field label="Date">{(id) => <input id={id} type="date" className={inputClass} value={d.date} onChange={(e) => set('date', e.target.value)} />}</Field>
        <Field label="Title (optional)">{(id) => <input id={id} className={inputClass} value={d.title} onChange={(e) => set('title', e.target.value)} />}</Field>
      </div>
      <Field label="What stayed with you">{(id) => <textarea id={id} rows={5} className={inputClass} value={d.text} onChange={(e) => set('text', e.target.value)} />}</Field>
      <div className="flex gap-2">
        <Button type="submit">Save</Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export default function Reflections() {
  const { today } = useFaith();
  const all = useList('islamicReflection');
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState(null);
  const list = useMemo(
    () => all.filter((r) => filter === 'all' || r.kind === filter).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [all, filter]
  );
  const blank = { date: today, kind: 'lesson', title: '', text: '' };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <SectionTitle icon="PencilLine" sub="Lessons, khutbah notes and things that moved you. Just for you.">
          Reflections
        </SectionTitle>
        {editing === 'new' ? (
          <Form initial={blank} onDone={() => setEditing(null)} />
        ) : (
          <Button variant="soft" onClick={() => setEditing('new')}>
            <Icon name="Plus" size={16} /> Write a reflection
          </Button>
        )}
      </Card>
      <Card className="flex flex-col gap-3">
        <div className="-mx-1 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Show">
          {[{ value: 'all', label: 'All' }, ...REFLECTION_KINDS].map((k) => (
            <button key={k.value} type="button" aria-pressed={filter === k.value} onClick={() => setFilter(k.value)} className={chipClass(filter === k.value)}>
              {k.label}
            </button>
          ))}
        </div>
        {!list.length && <p className="text-sm text-muted">Nothing here yet. Want to write one small thing?</p>}
        <ul className="flex flex-col gap-3">
          {list.map((r) =>
            editing === r.id ? (
              <li key={r.id} className="rounded-2xl border border-line p-4">
                <Form initial={r} onDone={() => setEditing(null)} />
              </li>
            ) : (
              <li key={r.id} className="rounded-2xl bg-surface-2 p-4">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs uppercase tracking-widest text-muted">
                      {kindLabel(r.kind)} · {format(fromKey(r.date), 'd MMM yyyy')}
                    </p>
                    {r.title && <p className="font-heading text-xl">{r.title}</p>}
                  </div>
                  <button type="button" className="min-h-11 min-w-11 rounded-full hover:bg-line" onClick={() => setEditing(r.id)} aria-label="Edit reflection">
                    <Icon name="Pencil" size={16} />
                  </button>
                  <button type="button" className="min-h-11 min-w-11 rounded-full text-muted hover:bg-line" onClick={() => useStore.getState().remove('islamicReflection', r.id, { label: 'Reflection removed' })} aria-label="Remove reflection">
                    <Icon name="X" size={16} />
                  </button>
                </div>
                <p className="mt-1 whitespace-pre-wrap">{r.text}</p>
              </li>
            )
          )}
        </ul>
      </Card>
    </div>
  );
}
