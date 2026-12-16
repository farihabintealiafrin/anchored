import { useState } from 'react';
import Modal from '../../components/ui/Modal.jsx';
import Button from '../../components/ui/Button.jsx';
import Choice from '../../components/ui/Choice.jsx';
import RichEditor from '../../components/ui/RichEditor.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { useStore } from '../../store/index.js';
import { dayKey } from '../../lib/dates.js';
import { cleanTime } from '../../store/selectors/reminders.js';
import { DEFAULT_OFFSETS, EVENT_CATEGORIES, REMINDER_OFFSETS, REPEATS, categoryOf, offsetsOf, safeLink } from '../../store/selectors/calendar.js';

const chip = (on) => `min-h-11 rounded-full px-3 text-sm transition ${on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink hover:bg-line'}`;

function startDraft(given) {
  // A repeating event is edited as a whole series, from its stored record (not one date's copy).
  const initial = (given?.id && useStore.getState().collections.event?.[given.id]) || given;
  const category = categoryOf(initial?.category).id;
  return {
    title: initial?.title || '',
    category: initial?.category ? category : 'Meeting',
    date: initial?.date || dayKey(),
    allDay: initial?.id ? !cleanTime(initial.startTime) : false,
    startTime: cleanTime(initial?.startTime) || '10:00',
    endTime: cleanTime(initial?.endTime) || '11:00',
    meetingLink: initial?.meetingLink || '',
    location: initial?.location || '',
    reminderOffsets: initial?.id ? offsetsOf(initial) : DEFAULT_OFFSETS[initial?.category ? category : 'Meeting'],
    prepNotes: initial?.prepNotes || { body: '', rich: '' },
    afterNotes: initial?.afterNotes || { body: '', rich: '' },
    repeat: initial?.repeat || 'none',
    repeatUntil: initial?.repeatUntil || '',
  };
}

/** Add or change an event. Prep notes use the same writing box as Heart. */
export default function EventEditor({ initial, onClose, onSaved, onDuplicate }) {
  const [d, setD] = useState(() => startDraft(initial));
  const [touchedReminders, setTouched] = useState(!!initial?.id || !!initial?.reminderOffsets);
  const set = (patch) => setD((x) => ({ ...x, ...patch }));

  const setCategory = (v) => {
    if (!v) return;
    set(touchedReminders ? { category: v } : { category: v, reminderOffsets: DEFAULT_OFFSETS[v] });
  };
  const toggleOffset = (id) => {
    setTouched(true);
    set({ reminderOffsets: d.reminderOffsets.includes(id) ? d.reminderOffsets.filter((x) => x !== id) : [...d.reminderOffsets, id] });
  };

  function save() {
    if (!d.title.trim()) return toast({ message: 'Give it a short name, and it will be ready.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date)) return toast({ message: 'Choose the day for this one.' });
    const start = d.allDay ? '' : cleanTime(d.startTime);
    if (!d.allDay && !start) return toast({ message: 'Pick a start time, or make it an all-day event.' });
    const end = d.allDay ? '' : cleanTime(d.endTime) || '';
    if (d.repeat !== 'none' && d.repeatUntil && d.repeatUntil < d.date) return toast({ message: 'The “until” day comes before the first day. Pick a later one?' });
    if (d.meetingLink.trim() && !safeLink(d.meetingLink)) return toast({ message: 'That meeting link doesn’t look like a web address. Check it once more?' });
    const order = REMINDER_OFFSETS.map((o) => o.id);
    const rec = {
      title: d.title.trim(),
      category: d.category,
      date: d.date,
      startTime: start || '',
      endTime: end && start && end > start ? end : '',
      meetingLink: safeLink(d.meetingLink),
      location: d.location.trim(),
      reminderOffsets: [...d.reminderOffsets].sort((a, b) => order.indexOf(b) - order.indexOf(a)),
      prepNotes: { body: d.prepNotes.body || '', rich: d.prepNotes.rich || '' },
      afterNotes: { body: d.afterNotes.body || '', rich: d.afterNotes.rich || '' },
      repeat: d.repeat,
      repeatUntil: d.repeat !== 'none' && d.repeatUntil ? d.repeatUntil : '',
    };
    const s = useStore.getState();
    if (initial?.id) s.update('event', initial.id, rec);
    else s.add('event', { ...rec, done: false });
    toast({ message: initial?.id ? 'Saved.' : 'Added to your calendar.' });
    if (rec.repeat === 'none') onSaved?.(rec.date);
    onClose();
  }

  function remove() {
    useStore.getState().remove('event', initial.id, { label: 'Event removed' });
    onClose();
  }

  return (
    <Modal open onClose={onClose} title={initial?.id ? 'Edit event' : 'New event'} variant="sheet" wide>
      <div className="flex flex-col gap-4">
        <Field label="What is it?">
          {(id) => <input id={id} className={inputClass} value={d.title} placeholder="e.g. Call with my supervisor" onChange={(e) => set({ title: e.target.value })} />}
        </Field>
        <Choice label="Kind" options={EVENT_CATEGORIES.map((c) => c.id)} value={d.category} onChange={setCategory} size="sm" />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Day">
            {(id) => <input id={id} type="date" className={inputClass} value={d.date} onChange={(e) => set({ date: e.target.value })} />}
          </Field>
          {!d.allDay && (
            <>
              <Field label="Starts">
                {(id) => <input id={id} type="time" className={inputClass} value={d.startTime} onChange={(e) => set({ startTime: e.target.value })} />}
              </Field>
              <Field label="Ends (optional)">
                {(id) => <input id={id} type="time" className={inputClass} value={d.endTime} onChange={(e) => set({ endTime: e.target.value })} />}
              </Field>
            </>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Repeat">
            {(id) => (
              <select id={id} className={inputClass} value={d.repeat} onChange={(e) => set({ repeat: e.target.value })}>
                {REPEATS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {d.repeat !== 'none' && (
            <Field label="Until (optional)" hint="Leave empty to keep it going. You can skip single dates from the card.">
              {(id) => <input id={id} type="date" className={inputClass} value={d.repeatUntil} min={d.date} onChange={(e) => set({ repeatUntil: e.target.value })} />}
            </Field>
          )}
        </div>
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={d.allDay} onChange={(e) => set({ allDay: e.target.checked })} />
          All day (a deadline or a date, no set time)
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Meeting link (optional)" hint="Zoom, Meet or Teams. A Join button appears on the card.">
            {(id) => <input id={id} type="url" inputMode="url" className={inputClass} value={d.meetingLink} placeholder="https://" onChange={(e) => set({ meetingLink: e.target.value })} />}
          </Field>
          <Field label="Place (optional)">
            {(id) => <input id={id} className={inputClass} value={d.location} placeholder="e.g. Room 402, or online" onChange={(e) => set({ location: e.target.value })} />}
          </Field>
        </div>
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">Remind me</legend>
          <div className="flex flex-wrap gap-1">
            {REMINDER_OFFSETS.map((o) => (
              <button key={o.id} type="button" aria-pressed={d.reminderOffsets.includes(o.id)} onClick={() => toggleOffset(o.id)} className={chip(d.reminderOffsets.includes(o.id))}>
                {o.label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-muted">
            {d.allDay ? 'For all-day events: 8 am on the day, or 9 am the day or week before.' : 'Rings in the app, and on your devices once push is set up in Settings → Reminders.'}
          </p>
        </fieldset>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold">Prep notes</p>
          <RichEditor
          id="event-prep"
          key={initial?.id || 'new'}
          label="Prep notes"
          value={d.prepNotes}
          onChange={(v) => set({ prepNotes: v })}
          minHeight="7rem"
          placeholder="What to ask, what to bring, what to share…"
          />
        </div>
        {initial?.id && (
          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold">Notes afterwards</p>
            <RichEditor
              id="event-after"
              key={`${initial.id}-after`}
              label="Notes afterwards"
              value={d.afterNotes}
              onChange={(v) => set({ afterNotes: v })}
              minHeight="6rem"
              placeholder="What was said, advice to keep, what you shared…"
            />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={save}>
            <Icon name="Check" size={16} /> Save
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          {initial?.id && onDuplicate && (
            <Button variant="ghost" onClick={() => onDuplicate({ ...useStore.getState().collections.event[initial.id], id: undefined, title: `${d.title} (copy)`, done: false, doneDates: [], skipDates: [], afterNotes: undefined })}>
              <Icon name="Layers" size={16} /> Duplicate
            </Button>
          )}
          {initial?.id && (
            <Button variant="quiet" className="ml-auto" onClick={remove}>
              Remove
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
