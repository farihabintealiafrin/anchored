import { useState } from 'react';
import Modal from '../ui/Modal.jsx';
import Button from '../ui/Button.jsx';
import { Field, inputClass } from '../ui/Field.jsx';
import { useUi } from './uiStore.js';
import { useStore } from '../../store/index.js';
import { useSettings } from '../../store/hooks.js';
import { toast } from '../ui/toastStore.js';
import { dayKey } from '../../lib/dates.js';
import HabitChecklist from '../../rooms/today/HabitChecklist.jsx';
import { Icon } from '../ui/RoomIcon.jsx';

const TYPES = [
  { id: 'task', label: 'Task', icon: 'PencilLine', placeholder: 'What needs doing?' },
  { id: 'habit', label: 'Habit check', icon: 'SquareCheck' },
  { id: 'parking', label: 'Parking Lot', icon: 'SquareParking', placeholder: 'A thought to set down for later' },
  { id: 'rambling', label: 'Rambling', icon: 'Feather', placeholder: 'Whatever is on your mind, unpolished' },
  { id: 'research', label: 'Research idea', icon: 'Lightbulb', placeholder: 'A half-baked question, a dataset, a paper…' },
  { id: 'rejection', label: 'Rejection', icon: 'Award', placeholder: 'What you asked for (the no is proof you asked)' },
  { id: 'mentorNote', label: 'Mentor note', icon: 'MessageCircle', placeholder: 'What you talked about, or advice worth keeping' },
  { id: 'dare', label: 'Dare', icon: 'Flame', placeholder: 'I will try ___ regardless of the outcome.' },
  { id: 'goodThing', label: 'Good thing', icon: 'Flower2', placeholder: 'One good thing today?' },
  { id: 'quote', label: 'Book quote', icon: 'Quote', placeholder: 'The line that stayed with you' },
  { id: 'expense', label: 'Expense', icon: 'Wallet', placeholder: 'What was it for?' },
];

const THANKS = {
  task: 'Added to today. One thing at a time.',
  parking: 'Parked. Your mind can let it rest now.',
  rambling: 'Kept in your reflections. Thank you for letting it out.',
  research: 'Saved to your research ideas.',
  rejection: 'Logged in Dare & Do. +10 XP and a Badge of Courage.',
  mentorNote: 'Note kept with them.',
  dare: 'Dare written down. That already took courage.',
  goodThing: 'Kept. Thank you for noticing it.',
  quote: 'Quote saved.',
  expense: 'Expense noted.',
};

/** The (+) button: capture anything in two taps from anywhere. */
export default function QuickCapture() {
  const { capture, open, close } = useUi();
  const settings = useSettings();
  const [text, setText] = useState('');
  const [extra, setExtra] = useState('');
  const [category, setCategory] = useState('');
  const [mentorId, setMentorId] = useState('');
  const categories = useStore((st) => st.collections.budgetCategory);
  const mentorMap = useStore((st) => st.collections.mentor);
  const mentors = Object.values(mentorMap || {})
    .filter((m) => !m.deletedAt && !m.archived)
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const type = TYPES.find((t) => t.id === capture);

  function save(e) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    const { add } = useStore.getState();
    const date = dayKey();
    if (capture === 'task') add('task', { title: t, list: 'today', date, done: false });
    if (capture === 'parking') add('task', { title: t, list: 'parking', done: false });
    if (capture === 'rambling') add('reflection', { date, kind: 'rambling', prompt: '', title: '', body: t, tags: [], maybePublish: false });
    if (capture === 'research') add('researchNote', { kind: 'idea', title: t, text: '', link: '', tags: [] });
    if (capture === 'rejection') add('dare', { date, text: t, outcome: 'rejected' });
    if (capture === 'mentorNote') {
      const who = mentorId || mentors[0]?.id;
      if (!who) return;
      add('mentorNote', { mentorId: who, date, kind: 'talk', text: t });
    }
    if (capture === 'dare') add('dare', { date, text: t, outcome: 'inProgress' });
    if (capture === 'goodThing') add('wellbeingEntry', { date, kind: 'goodThing', text: t });
    if (capture === 'quote') add('bookQuote', { text: t, bookTitle: extra.trim() || null });
    if (capture === 'expense') {
      const amount = Number(extra);
      if (!amount) return;
      add('transaction', { date, type: 'expense', amount, note: t, categoryId: category || null, currency: settings.currency });
    }
    toast({ message: THANKS[capture] });
    setText('');
    setExtra('');
    close('capture');
  }

  return (
    <>
      <button
        onClick={() => open('capture', 'menu')}
        className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-3xl text-accent-ink shadow-lg transition hover:scale-105 md:bottom-6 md:right-6"
        aria-label="Quick capture"
      >
        +
      </button>
      <Modal open={!!capture} onClose={() => close('capture')} title={type ? type.label : 'Capture something'} variant="sheet">
        {!type && (
          <ul className="grid grid-cols-2 gap-2">
            {TYPES.map((t) => (
              <li key={t.id}>
                <button className="flex min-h-14 w-full items-center gap-2 rounded-xl bg-surface-2 px-3 text-left" onClick={() => open('capture', t.id)}>
                  <Icon name={t.icon} className="text-accent" />
                  {t.label}
                </button>
              </li>
            ))}
          </ul>
        )}
        {type?.id === 'habit' && (
          <HabitChecklist />
        )}
        {type && type.id !== 'habit' && (
          <form onSubmit={save} className="flex flex-col gap-3">
            <div role="radiogroup" aria-label="Where it goes" className="flex flex-wrap gap-1.5">
              {TYPES.filter((t) => t.id !== 'habit').map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={t.id === type.id}
                  onClick={() => open('capture', t.id)}
                  className={`inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm ${t.id === type.id ? 'bg-accent text-accent-ink' : 'bg-surface-2'}`}
                >
                  <Icon name={t.icon} size={14} />
                  {t.label}
                </button>
              ))}
            </div>
            <Field label={type.label} hint="Enter saves. Shift + Enter for a new line.">
              {(id) => (
                <textarea
                  id={id}
                  rows={2}
                  className={inputClass}
                  placeholder={type.placeholder}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                  autoFocus
                />
              )}
            </Field>
            {type.id === 'mentorNote' && (mentors.length ? (
              <Field label="With whom?">
                {(id) => (
                  <select id={id} className={inputClass} value={mentorId || mentors[0].id} onChange={(e) => setMentorId(e.target.value)}>
                    {mentors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            ) : (
              <p className="text-sm text-muted">Nobody in Mind → Mentors yet. Add someone there first, and their notes can land here.</p>
            ))}
            {type.id === 'expense' && (
              <Field label={`Amount (${settings.currencySymbol})`}>
                {(id) => <input id={id} inputMode="decimal" className={inputClass} value={extra} onChange={(e) => setExtra(e.target.value.replace(/[^\d.]/g, ''))} />}
              </Field>
            )}
            {type.id === 'expense' && (
              <Field label="Category">
                {(id) => (
                  <select id={id} className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="">Not sorted yet</option>
                    {Object.values(categories || {})
                      .filter((c) => !c.deletedAt && !c.savings)
                      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                )}
              </Field>
            )}
            {type.id === 'quote' && (
              <Field label="From which book? (optional)">
                {(id) => <input id={id} className={inputClass} value={extra} onChange={(e) => setExtra(e.target.value)} />}
              </Field>
            )}
            <div className="flex gap-2">
              <Button type="submit">Keep it</Button>
              <Button variant="ghost" onClick={() => open('capture', 'menu')}>
                Back
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
