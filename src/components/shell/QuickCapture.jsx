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
  { id: 'dare', label: 'Dare', icon: 'Flame', placeholder: 'I will try ___ regardless of the outcome.' },
  { id: 'goodThing', label: 'Good thing', icon: 'Flower2', placeholder: 'One good thing today?' },
  { id: 'quote', label: 'Book quote', icon: 'Quote', placeholder: 'The line that stayed with you' },
  { id: 'expense', label: 'Expense', icon: 'Wallet', placeholder: 'What was it for?' },
];

const THANKS = {
  task: 'Added to today. One thing at a time.',
  parking: 'Parked. Your mind can let it rest now.',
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
  const categories = useStore((st) => st.collections.budgetCategory);
  const type = TYPES.find((t) => t.id === capture);

  function save(e) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    const { add } = useStore.getState();
    const date = dayKey();
    if (capture === 'task') add('task', { title: t, list: 'today', date, done: false });
    if (capture === 'parking') add('task', { title: t, list: 'parking', done: false });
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
            <Field label={type.label}>
              {(id) => (
                <textarea id={id} rows={3} className={inputClass} placeholder={type.placeholder} value={text} onChange={(e) => setText(e.target.value)} autoFocus />
              )}
            </Field>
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
