import Fold from '../../components/ui/Fold.jsx';
import { useMemo, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { useSettings } from '../../store/hooks.js';
import { useCollections } from '../../store/useDerived.js';
import { useNow } from '../../hooks/useNow.js';
import { timeLabel, dayKey } from '../../lib/dates.js';
import { downloadText } from '../../lib/download.js';
import { buildIcs } from '../../lib/ics.js';
import { notifyPermission, askToNotify, showNotification } from '../../lib/notify.js';
import { toast } from '../../components/ui/toastStore.js';
import PushSetup from './PushSetup.jsx';
import { PLAN_DEFAULTS } from '../../store/selectors/planAhead.js';
import { format, parseISO } from 'date-fns';
import { WEEKDAYS, REMINDER_IDEAS, reminderList, repeatLabel, upcomingReminders, cleanTime } from '../../store/selectors/reminders.js';

const chip = (on) => `min-h-11 min-w-11 rounded-full px-3 text-sm transition ${on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink hover:bg-line'}`;
const EMPTY = { title: '', time: '09:00', repeat: 'daily', days: [], date: '', note: '', about: { kind: 'none', id: '' } };

function TimeField({ label, value, onChange }) {
  return (
    <label className="ml-8 flex items-center gap-2 text-sm">
      {label}
      <input type="time" className={`${inputClass} !w-32`} value={value} onChange={(e) => cleanTime(e.target.value) && onChange(cleanTime(e.target.value))} />
    </label>
  );
}

/** Planning nudges: one place to set each plan, worked out each day (nothing stored per reminder). */
function PlanningToggles({ s, save }) {
  const p = { ...PLAN_DEFAULTS, ...s };
  const starts = p.planFrom ? `Starting ${format(parseISO(p.planFrom), 'd MMMM yyyy')}.` : '';
  return (
    <div className="mt-2 flex flex-col gap-1 border-t border-line pt-2">
      <p className="text-sm font-semibold">Planning ahead</p>
      <p className="text-xs text-muted">{starts} Each one opens the one place that plan lives, so nothing is written twice.</p>
      <Toggle label="Each night: plan tomorrow's Top 3" hint="Opens Today; the three you write are tomorrow's Top 3." checked={p.planDay} onChange={(v) => save({ planDay: v })} />
      {p.planDay && <TimeField label="At" value={p.planDayTime} onChange={(v) => save({ planDayTime: v })} />}
      <Toggle label="Weekend: plan the week ahead" hint="Opens the 2-Minute Weekly Reset on Home; next week's Top 3 then shows on Today all week." checked={p.planWeek} onChange={(v) => save({ planWeek: v })} />
      {p.planWeek && (
        <div className="ml-8 flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-2">
            On
            <select className={`${inputClass} !w-32`} value={p.planWeekDay} onChange={(e) => save({ planWeekDay: Number(e.target.value) })}>
              {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            at
            <input type="time" className={`${inputClass} !w-32`} value={p.planWeekTime} onChange={(e) => cleanTime(e.target.value) && save({ planWeekTime: cleanTime(e.target.value) })} />
          </label>
        </div>
      )}
      <Toggle label="Two days before a month ends: next month's main goals" hint="Opens Home, where the month plan card waits for the last three days of the month." checked={p.planMonth} onChange={(v) => save({ planMonth: v })} />
      {p.planMonth && <TimeField label="At" value={p.planMonthTime} onChange={(v) => save({ planMonthTime: v })} />}
    </div>
  );
}

function Toggle({ label, checked, onChange, hint }) {
  return (
    <label className="flex min-h-11 items-start gap-3">
      <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--accent)]" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        {label}
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

function ReminderForm({ initial, onDone, collections }) {
  const [d, setD] = useState(() => ({ ...EMPTY, ...initial, about: { ...EMPTY.about, ...(initial?.about || {}) } }));
  const set = (patch) => setD((x) => ({ ...x, ...patch }));
  const options = useMemo(() => {
    const live = (c) => Object.values(collections[c] || {}).filter((r) => !r.deletedAt);
    return {
      habit: live('habit').filter((h) => !h.archived).map((h) => ({ id: h.id, label: h.name })),
      course: live('course').map((c) => ({ id: c.id, label: c.title })),
      task: live('task').filter((t) => !t.done).map((t) => ({ id: t.id, label: t.title })),
      opportunity: live('opportunity').map((o) => ({ id: o.id, label: o.title })),
    };
  }, [collections]);
  const list = options[d.about.kind] || [];

  function save() {
    const time = cleanTime(d.time);
    if (!time) return toast({ message: 'Pick a time for this one, and it will ring then.' });
    if (d.repeat === 'days' && !d.days.length) return toast({ message: 'Choose at least one day.' });
    if (d.repeat === 'once' && !d.date) return toast({ message: 'Choose the day for this one.' });
    const named = list.find((o) => o.id === d.about.id)?.label;
    const rec = { title: d.title.trim() || named || 'A gentle reminder', time, repeat: d.repeat, days: d.days, date: d.date || null, note: d.note.trim(), about: d.about, enabled: true };
    if (initial?.id) useStore.getState().update('reminder', initial.id, rec);
    else useStore.getState().add('reminder', rec);
    onDone();
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-surface-2 p-4">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="What to remember">
          {(id) => <input id={id} className={inputClass} value={d.title} placeholder="e.g. Ten minutes of Arabic" onChange={(e) => set({ title: e.target.value })} />}
        </Field>
        <Field label="Time">
          {(id) => <input id={id} type="time" className={inputClass} value={d.time} onChange={(e) => set({ time: e.target.value })} />}
        </Field>
        <Field label="Repeat">
          {(id) => (
            <select id={id} className={inputClass} value={d.repeat} onChange={(e) => set({ repeat: e.target.value })}>
              <option value="daily">Every day</option>
              <option value="days">On chosen days</option>
              <option value="once">Once</option>
            </select>
          )}
        </Field>
        {d.repeat === 'once' && (
          <Field label="Day">
            {(id) => <input id={id} type="date" className={inputClass} value={d.date || ''} min={dayKey()} onChange={(e) => set({ date: e.target.value })} />}
          </Field>
        )}
        <Field label="It's about" hint="Tapping the reminder opens that page.">
          {(id) => (
            <select id={id} className={inputClass} value={d.about.kind} onChange={(e) => set({ about: { kind: e.target.value, id: '' } })}>
              <option value="none">Nothing in particular</option>
              <option value="habit">A habit</option>
              <option value="course">A course</option>
              <option value="task">A task</option>
              <option value="opportunity">An opportunity</option>
              <option value="faith">Faith</option>
            </select>
          )}
        </Field>
        {list.length > 0 && (
          <Field label={`Which ${d.about.kind}`}>
            {(id) => (
              <select id={id} className={inputClass} value={d.about.id} onChange={(e) => set({ about: { ...d.about, id: e.target.value } })}>
                <option value="">Any</option>
                {list.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
      </div>
      {d.repeat === 'days' && (
        <div role="group" aria-label="Days" className="flex flex-wrap gap-1">
          {WEEKDAYS.map((w, i) => {
            const on = d.days.includes(i);
            return (
              <button key={w} type="button" aria-pressed={on} className={chip(on)} onClick={() => set({ days: on ? d.days.filter((x) => x !== i) : [...d.days, i] })}>
                {w}
              </button>
            );
          })}
        </div>
      )}
      <Field label="A note (optional)">
        {(id) => <input id={id} className={inputClass} value={d.note} onChange={(e) => set({ note: e.target.value })} />}
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button onClick={save}>{initial?.id ? 'Save' : 'Add reminder'}</Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function NotifyStatus({ s, save }) {
  const [perm, setPerm] = useState(notifyPermission);
  async function turnOn() {
    const p = await askToNotify();
    setPerm(p);
    if (p === 'granted') {
      save({ notify: true });
      showNotification({ title: 'Anchored', body: 'Notifications are on. This is how a reminder will look.', tag: 'anchored-test' });
    } else if (p === 'denied') {
      toast({ message: 'This device said no for now. You can allow it later in the browser’s site settings.' });
    }
  }
  if (perm === 'unsupported') {
    return <p className="text-sm text-muted">This browser can't show notifications, so reminders appear inside Anchored while it's open.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      {perm === 'granted' ? (
        <Toggle
          label="Show reminders as notifications on this device"
          hint="When Anchored is open but you're looking at something else, the reminder appears as a notification. While you're in Anchored it appears as a gentle note at the bottom."
          checked={s.notify}
          onChange={(v) => save({ notify: v })}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="soft" onClick={turnOn}>
            <Icon name="Bell" size={16} /> Allow notifications on this device
          </Button>
          {perm === 'denied' && <p className="text-sm text-muted">Blocked here before. To allow it: tap the lock icon by the web address → Site settings → Notifications → Allow.</p>}
        </div>
      )}
      <p className="text-xs text-muted">Notification text can show on a lock screen, so keep reminder titles as private as you like.</p>
    </div>
  );
}

export default function Reminders() {
  const settings = useSettings();
  const collections = useCollections();
  const now = useNow(60000);
  const s = settings.reminders || {};
  const save = (patch) => useStore.getState().setSingleton('settings', { reminders: { ...s, ...patch } });
  const list = useMemo(() => reminderList(collections), [collections]);
  const coming = useMemo(() => upcomingReminders(collections, settings, now), [collections, settings, now]);
  const [editing, setEditing] = useState(null); // null | {} (new) | record

  function exportCalendar(prayerDays) {
    downloadText(`anchored-reminders-${dayKey()}.ics`, buildIcs({ reminders: list, settings, prayerDays }), 'text/calendar');
    toast({ message: 'Calendar file saved. The steps below show how to add it to Google Calendar.' });
  }

  return (
    <div className="flex flex-col gap-4">
      <NotifyStatus s={s} save={save} />

      <div className="flex flex-col gap-1">
        <Toggle label="Before each prayer" hint="A quiet note before Fajr, Dhuhr, Asr, Maghrib and Isha, from the times in Prayer times below." checked={s.prayers} onChange={(v) => save({ prayers: v })} />
        {s.prayers && (
          <Field label="How early">
            {(id) => (
              <select id={id} className={`${inputClass} md:w-60`} value={s.prayerLeadMinutes ?? 10} onChange={(e) => save({ prayerLeadMinutes: Number(e.target.value) })}>
                {[0, 5, 10, 15, 20, 30].map((m) => (
                  <option key={m} value={m}>
                    {m ? `${m} minutes before` : 'At the time'}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
        <Toggle label="Before clock-out" hint="A note thirty minutes before your clock-out time." checked={s.clockOut} onChange={(v) => save({ clockOut: v })} />
        <PlanningToggles s={s} save={save} />
      </div>

      <Fold card={false} headingLevel={3} name="settings-reminders-mine" title="Your reminders" summary={list.length ? `${list.length} ${list.length === 1 ? 'reminder' : 'reminders'}. Tap to see or change them.` : 'None yet. Tap to add one.'}>
        {list.length ? (
          <ul className="flex flex-col gap-2">
            {list.map((r) =>
              editing?.id === r.id ? (
                <li key={r.id}>
                  <ReminderForm initial={r} collections={collections} onDone={() => setEditing(null)} />
                </li>
              ) : (
                <li key={r.id} className={`flex flex-wrap items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2 ${r.enabled === false ? 'border border-dashed border-line' : ''}`}>
                  <span className="w-20 shrink-0 font-semibold">{timeLabel(r.time)}</span>
                  <span className="min-w-[10rem] flex-1">
                    {r.title}
                    <span className="block text-xs text-muted">{repeatLabel(r)}{r.enabled === false ? ' · resting' : ''}</span>
                  </span>
                  <span className="flex gap-3">
                  <Button variant="quiet" onClick={() => useStore.getState().update('reminder', r.id, { enabled: r.enabled === false })}>
                    {r.enabled === false ? 'Wake' : 'Rest'}
                  </Button>
                  <Button variant="quiet" onClick={() => setEditing(r)}>
                    Edit
                  </Button>
                  <Button variant="quiet" onClick={() => useStore.getState().remove('reminder', r.id, { label: 'Reminder removed' })}>
                    Remove
                  </Button>
                  </span>
                </li>
              )
            )}
          </ul>
        ) : (
          <p className="text-muted">Nothing here yet. Want to add one small nudge?</p>
        )}
        {editing && !editing.id ? (
          <div className="mt-3">
            <ReminderForm initial={editing} collections={collections} onDone={() => setEditing(null)} />
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            <Button variant="soft" className="self-start" onClick={() => setEditing({})}>
              <Icon name="Plus" size={16} /> Add a reminder
            </Button>
            <div className="flex flex-wrap gap-2">
              <span className="self-center text-xs text-muted">Ideas:</span>
              {REMINDER_IDEAS.map((idea) => (
                <button key={idea.title} type="button" className="min-h-11 rounded-full bg-surface-2 px-3 text-sm hover:bg-line" onClick={() => setEditing({ ...idea, days: idea.days || [] })}>
                  {idea.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </Fold>

      {coming.length > 0 && (
        <Fold card={false} headingLevel={3} name="settings-reminders-coming" title="Coming up" defaultOpen={false} summary={`Next: ${coming[0].title}`}>
          <ul className="flex flex-col gap-1 text-sm">
            {coming.map((r) => (
              <li key={r.key} className="flex gap-2">
                <span className="w-28 shrink-0 text-muted">
                  {r.at.toDateString() === now.toDateString() ? 'Today' : 'Tomorrow'} {r.at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                </span>
                <span>{r.title}</span>
              </li>
            ))}
          </ul>
        </Fold>
      )}

      <Fold card={false} headingLevel={3} name="settings-reminders-push" title="Push reminders (even when Anchored is closed)" defaultOpen={false} summary="Set up once, then turn on per device. Tap to open.">
        <PushSetup s={s} save={save} />
      </Fold>

      <details className="rounded-2xl bg-surface-2 p-4">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">Or: add them to your calendar</summary>
        <p className="mt-2 text-sm">
          Another way to be reminded with Anchored closed, with no setup in Supabase: save your reminders as a calendar file and add it to Google Calendar once. Your calendar
          then rings them everywhere you're signed in.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="soft" onClick={() => exportCalendar(0)} disabled={!list.length}>
            <Icon name="CalendarPlus" size={16} /> Save my reminders
          </Button>
          <Button variant="soft" onClick={() => exportCalendar(30)}>
            <Icon name="CalendarPlus" size={16} /> Save reminders + 30 days of prayer times
          </Button>
        </div>
        <ol className="mt-3 list-decimal pl-5 text-sm text-muted">
          <li>On a computer, open calendar.google.com. Next to “Other calendars” tap +, then “Create new calendar”, and name it “Anchored”.</li>
          <li>Open that calendar's settings and set its default notification to “0 minutes before”, so each one rings on time.</li>
          <li>Go to Settings → Import & export → Import, choose the file you saved, pick the “Anchored” calendar, then Import.</li>
          <li>To change things later, delete the “Anchored” calendar and import a fresh file. Prayer times shift, so refresh the prayer file each month.</li>
        </ol>
      </details>
    </div>
  );
}
