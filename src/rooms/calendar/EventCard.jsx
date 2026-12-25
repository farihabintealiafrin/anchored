import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import RichText from '../../components/ui/RichText.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { timeLabel } from '../../lib/dates.js';
import { downloadText } from '../../lib/download.js';
import { buildEventIcs } from '../../lib/ics.js';
import { toast } from '../../components/ui/toastStore.js';
import { dayKey } from '../../lib/dates.js';
import { cleanTime } from '../../store/selectors/reminders.js';
import {
  EVENT_CATEGORIES, REMINDER_OFFSETS, categoryOf, countdown, eventEnd, eventStart, googleCalendarUrl, isAllDay, isRepeating, offsetsOf, repeatLabelOf, rruleOf, safeLink,
} from '../../store/selectors/calendar.js';

const s = () => useStore.getState();
const current = (id) => s().collections.event?.[id];

/** Done for this event, or for just this date of a repeating one. */
export function toggleEventDone(e) {
  const rec = current(e.id);
  if (!rec) return;
  if (!isRepeating(rec)) return s().update('event', e.id, { done: !rec.done });
  const list = rec.doneDates || [];
  s().update('event', e.id, { doneDates: list.includes(e.date) ? list.filter((d) => d !== e.date) : [...list, e.date] });
}

/** Leaves out one date of a repeating event (the rest stay), with an undo. */
export function skipOccurrence(e) {
  const rec = current(e.id);
  if (!rec) return;
  const before = rec.skipDates || [];
  s().update('event', e.id, { skipDates: [...new Set([...before, e.date])] });
  toast({ message: 'Skipped this one. The others stay.', action: { label: 'Undo', run: () => s().update('event', e.id, { skipDates: before }) } });
}

/** A follow-up task for Today, linked back to the event. */
export function followUpTask(e) {
  s().add('task', { title: `Follow up: ${e.title || 'event'}`, list: 'today', date: dayKey(), done: false, eventId: e.id });
  toast({ message: 'Added to Today.' });
}

const notesOf = (e) => [
  ['Prep notes', e.prepNotes],
  ['Notes afterwards', e.afterNotes],
].filter(([, n]) => String(n?.body || '').trim());

const TONE = { accent: 'var(--accent)', accent2: 'var(--accent-2)', ink: 'var(--text)', muted: 'var(--muted)' };

/** The small mark for a kind of event: its own shape and a theme colour. */
export function CategoryMark({ category, small = false, onAccent = false }) {
  const c = categoryOf(category);
  const size = small ? 7 : 10;
  const color = onAccent ? 'var(--accent-ink)' : TONE[c.tone];
  const style = { width: size, height: size, display: 'inline-block', flexShrink: 0 };
  if (c.shape === 'circle') Object.assign(style, { borderRadius: '9999px', background: color });
  if (c.shape === 'square') Object.assign(style, { borderRadius: 1, background: color });
  if (c.shape === 'diamond') Object.assign(style, { background: color, transform: 'rotate(45deg) scale(0.85)' });
  if (c.shape === 'ring') Object.assign(style, { borderRadius: '9999px', border: `1.5px solid ${color}` });
  return <span aria-hidden="true" style={style} />;
}

export function CategoryLegend() {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {EVENT_CATEGORIES.map((c) => (
        <span key={c.id} className="flex items-center gap-1.5">
          <CategoryMark category={c.id} /> {c.id}
        </span>
      ))}
    </p>
  );
}

const linkBtn = 'inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition';

function whenText(e) {
  if (isAllDay(e)) return 'All day';
  const end = cleanTime(e.endTime);
  return `${timeLabel(cleanTime(e.startTime))}${end && end > cleanTime(e.startTime) ? ` – ${timeLabel(end)}` : ''}`;
}

/** One event: time, countdown, Join, prep notes, Done, and adding it to another calendar. */
export default function EventCard({ event: e, now, onEdit, compact = false }) {
  const [notesOpen, setNotesOpen] = useState(false);
  const link = safeLink(e.meetingLink);
  const notes = notesOf(e);
  const cd = countdown(e, now);
  const repeating = isRepeating(e);
  const over = e.done || cd === 'Passed';
  const toggleDone = () => toggleEventDone(e);
  const downloadIcs = () => {
    const minutes = offsetsOf(e).map((id) => REMINDER_OFFSETS.find((o) => o.id === id).minutes);
    const text = buildEventIcs(e, { start: eventStart(e), end: eventEnd(e), allDay: isAllDay(e), offsets: isAllDay(e) ? minutes.filter((m) => m >= 1440) : minutes, rrule: rruleOf(e) });
    downloadText(`${(e.title || 'event').replace(/[^\w-]+/g, '-').slice(0, 40)}.ics`, text, 'text/calendar');
  };

  return (
    <article className={`flex flex-col gap-2 rounded-2xl border border-line p-3 ${e.done ? 'border-dashed' : ''}`}>
      <div className="flex items-start gap-3">
        <span className="mt-2">
          <CategoryMark category={e.category} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className={`font-semibold ${e.done ? 'line-through decoration-1' : ''}`}>{e.title || 'Untitled'}</h3>
          <p className="text-sm text-muted">
            {whenText(e)} · {categoryOf(e.category).id}
            {e.location ? ` · ${e.location}` : ''}
          </p>
          {repeating && (
            <p className="flex items-center gap-1 text-xs text-muted">
              <Icon name="RotateCcw" size={12} /> {repeatLabelOf(e)}
            </p>
          )}
        </div>
        <span className="shrink-0 rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-muted">{cd}</span>
      </div>
      {!compact && (
        <>
          {notes.length > 0 && (
            <div>
              <button type="button" aria-expanded={notesOpen} onClick={() => setNotesOpen(!notesOpen)} className="flex min-h-11 items-center gap-2 text-sm text-muted hover:text-ink">
                <Icon name="ClipboardList" size={16} /> {notes.length === 2 ? 'Notes' : notes[0][0]}
                <Icon name="ChevronDown" size={16} className={`transition-transform ${notesOpen ? 'rotate-180' : ''}`} />
              </button>
              {notesOpen &&
                notes.map(([label, n]) => (
                  <div key={label} className="mt-1">
                    {notes.length === 2 && <p className="text-xs font-semibold text-muted">{label}</p>}
                    <RichText record={n} className="rounded-xl bg-surface-2 p-3 text-sm" />
                  </div>
                ))}
            </div>
          )}
          <div className="flex flex-wrap gap-1">
            {link && !e.done && (
              <a href={link} target="_blank" rel="noopener noreferrer" className={`${linkBtn} bg-accent text-accent-ink hover:opacity-90`}>
                <Icon name="ExternalLink" size={16} /> Join
              </a>
            )}
            <Button variant="soft" className="px-4 text-sm" onClick={toggleDone} aria-pressed={!!e.done}>
              <Icon name={e.done ? 'RotateCcw' : 'Check'} size={16} /> {e.done ? 'Not done' : 'Done'}
            </Button>
            <Button variant="ghost" className="px-4 text-sm" onClick={onEdit}>
              <Icon name="Pencil" size={16} /> Edit
            </Button>
            {over && (
              <Button variant="ghost" className="px-4 text-sm" onClick={() => followUpTask(e)} title="Adds a follow-up task to Today">
                <Icon name="ListChecks" size={16} /> Follow-up
              </Button>
            )}
            {repeating && !over && (
              <Button variant="ghost" className="px-4 text-sm" onClick={() => skipOccurrence(e)} title="Leaves out only this date">
                <Icon name="X" size={16} /> Skip this one
              </Button>
            )}
            <a href={googleCalendarUrl(e)} target="_blank" rel="noopener noreferrer" className={`${linkBtn} text-ink hover:bg-surface-2`} aria-label="Add to Google Calendar (opens in a new tab)" title="Opens Google Calendar with this filled in. Your prep notes stay here.">
              <Icon name="CalendarPlus" size={16} /> <span className="sm:hidden">Google</span>
              <span className="hidden sm:inline">Add to Google Calendar</span>
            </a>
            <Button variant="ghost" className="px-4 text-sm" onClick={downloadIcs} title="A calendar file for Apple, Outlook or any calendar app" aria-label="Download a calendar file (.ics)">
              <Icon name="Download" size={16} /> .ics
            </Button>
          </div>
        </>
      )}
      {compact && (
        <div className="flex gap-1">
          <Button variant="quiet" onClick={onEdit}>
            Open
          </Button>
          <Button variant="quiet" onClick={toggleDone}>
            {e.done ? 'Not done' : 'Mark done'}
          </Button>
          <Button variant="quiet" onClick={() => followUpTask(e)}>
            Follow-up
          </Button>
        </div>
      )}
    </article>
  );
}
