import { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import ProgressRing from '../../components/ui/ProgressRing.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { useFocus } from '../../components/shell/focusStore.js';
import { SURAHS, surahName } from '../../data/quran.js';
import { fromKey } from '../../lib/days.js';
import { pagesPerWeek, khatmProgress, quranLogs, quranTotals } from '../../store/selectors/faith.js';
import { useFaith, SectionTitle } from './shared.jsx';

const empty = (date) => ({ date, surah: '', juz: '', juzDone: false, pages: '', ayahs: '', minutes: '', note: '' });
const num = (v) => (v === '' || v == null || Number.isNaN(Number(String(v).replace(',', '.'))) ? null : Number(String(v).replace(',', '.')));

function LogForm({ initial, onDone }) {
  const [d, setD] = useState(initial);
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }));
  const editing = !!initial.id;

  function save(e) {
    e.preventDefault();
    const rec = {
      date: d.date,
      surah: num(d.surah),
      juz: num(d.juz),
      juzDone: !!(d.juz && d.juzDone),
      pages: num(d.pages),
      ayahs: num(d.ayahs),
      minutes: num(d.minutes),
      note: d.note.trim(),
      quick: false,
    };
    const s = useStore.getState();
    if (editing) s.update('quranLog', initial.id, rec);
    else s.add('quranLog', rec);
    onDone?.();
  }

  return (
    <form onSubmit={save} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Date">{(id) => <input id={id} type="date" required className={inputClass} value={d.date} onChange={(e) => set('date', e.target.value)} />}</Field>
      <Field label="Surah">
        {(id) => (
          <select id={id} className={inputClass} value={d.surah ?? ''} onChange={(e) => set('surah', e.target.value)}>
            <option value="">Any / several</option>
            {SURAHS.map((s) => (
              <option key={s.number} value={s.number}>
                {s.number}. {s.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Juz">
        {(id) => (
          <select id={id} className={inputClass} value={d.juz ?? ''} onChange={(e) => set('juz', e.target.value)}>
            <option value="">—</option>
            {Array.from({ length: 30 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                Juz {i + 1}
              </option>
            ))}
          </select>
        )}
      </Field>
      <label className="flex min-h-11 items-center gap-2 self-end text-sm font-semibold">
        <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" disabled={!d.juz} checked={!!d.juzDone} onChange={(e) => set('juzDone', e.target.checked)} />
        I finished this juz
      </label>
      <Field label="Pages" hint="Halves and parts are fine, e.g. 1.5 or 0.25.">{(id) => <input id={id} type="number" min={0} step="any" inputMode="decimal" className={inputClass} value={d.pages ?? ''} onChange={(e) => set('pages', e.target.value)} />}</Field>
      <Field label="Ayahs">{(id) => <input id={id} type="number" min={0} inputMode="numeric" className={inputClass} value={d.ayahs ?? ''} onChange={(e) => set('ayahs', e.target.value)} />}</Field>
      <Field label="Minutes">{(id) => <input id={id} type="number" min={0} inputMode="numeric" className={inputClass} value={d.minutes ?? ''} onChange={(e) => set('minutes', e.target.value)} />}</Field>
      <div className="sm:col-span-2 lg:col-span-4">
        <Field label="An ayah that stayed with me">
          {(id) => <textarea id={id} rows={2} className={inputClass} value={d.note || ''} onChange={(e) => set('note', e.target.value)} placeholder="Optional. A few words is plenty." />}
        </Field>
      </div>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
        <Button type="submit">{editing ? 'Save changes' : 'Log it'}</Button>
        {onDone && editing && (
          <Button variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

const describe = (q) =>
  [
    q.surah ? surahName(q.surah) : null,
    q.juz ? `Juz ${q.juz}${q.juzDone ? ' finished' : ''}` : null,
    q.pages ? `${q.pages} pages` : null,
    q.ayahs ? `${q.ayahs} ayahs` : null,
    q.minutes ? `${q.minutes} min` : null,
  ]
    .filter(Boolean)
    .join(' · ') || (q.fromFocus ? 'Focus time' : 'Read today');

/** The 30-cell juz grid. Each cell is a button: tap to mark a juz finished, or to take a mark back. */
export function JuzGrid({ progress, today }) {
  function toggle(cell) {
    const s = useStore.getState();
    if (!cell.done) {
      s.add('quranLog', { date: today, juz: cell.juz, juzDone: true, markOnly: true });
    } else if (cell.log?.markOnly) {
      s.remove('quranLog', cell.log.id, { label: `Juz ${cell.juz} unmarked` });
    } else {
      s.update('quranLog', cell.log.id, { juzDone: false });
    }
  }
  return (
    <ol className="grid grid-cols-6 gap-1.5 sm:grid-cols-10" aria-label="Juz completion, this khatm">
      {progress.cells.map((c) => (
        <li key={c.juz}>
          <button
            type="button"
            onClick={() => toggle(c)}
            aria-pressed={c.done}
            aria-label={`Juz ${c.juz}: ${c.done ? 'finished' : 'not yet'}. Tap to ${c.done ? 'unmark' : 'mark finished'}.`}
            title={c.done ? `Finished ${c.log?.date || ''}` : 'Not yet'}
            className={`flex h-12 w-full flex-col items-center justify-center rounded-lg text-sm transition ${c.done ? 'bg-accent text-accent-ink' : 'border border-line bg-surface-2 text-muted hover:bg-line'}`}
          >
            {c.done && <Icon name="Check" size={12} />}
            {c.juz}
          </button>
        </li>
      ))}
    </ol>
  );
}

export default function QuranLog() {
  const { collections, today } = useFaith();
  const [editing, setEditing] = useState(null);
  const logs = useMemo(() => quranLogs(collections).reverse(), [collections]);
  const weeks = useMemo(() => pagesPerWeek(collections, today), [collections, today]);
  const progress = useMemo(() => khatmProgress(collections), [collections]);
  const totals = useMemo(() => quranTotals(collections, today), [collections, today]);
  const running = useFocus((s) => s.running);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <SectionTitle icon="PencilLine" sub="Every entry ticks Reciting Quran for that day, on its own.">
          Log a reading
        </SectionTitle>
        <LogForm key={today} initial={empty(today)} />
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
          <Button variant="soft" disabled={!!running} onClick={() => useFocus.getState().start({ minutes: 25, link: { kind: 'quran', label: 'Quran' } })}>
            <Icon name="Timer" size={16} /> {running ? 'A focus timer is running' : 'Start a 25-minute Quran focus'}
          </Button>
          <span>Its minutes land here when it ends.</span>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <SectionTitle icon="TrendingUp" sub={`${totals.pagesThisWeek} pages and ${totals.minutesThisWeek} minutes this week, on ${totals.daysThisWeek} ${totals.daysThisWeek === 1 ? 'day' : 'days'}.`}>
            Pages per week
          </SectionTitle>
          <div className="h-52" role="img" aria-label={`Pages per week, last 8 weeks: ${weeks.map((w) => `${w.label} ${w.pages}`).join(', ')}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeks} margin={{ left: -20, right: 4, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} tickLine={false} />
                <YAxis stroke="var(--muted)" fontSize={12} allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'var(--surface-2)' }}
                  formatter={(v) => [`${v} pages`, 'Week of']}
                  labelFormatter={(l) => `Week of ${l}`}
                  contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' }}
                />
                <Bar dataKey="pages" name="Pages" fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="flex flex-col items-center justify-center gap-2 text-center">
          <SectionTitle icon="Sparkles">Khatm</SectionTitle>
          <ProgressRing value={progress.fraction} size={120} stroke={10} label={`${progress.done} of 30 juz this khatm`} />
          <p className="text-lg">
            <strong>{progress.done}</strong> of 30 juz
          </p>
          <p className="text-sm text-muted">
            {progress.khatms.length
              ? `${progress.khatms.length} ${progress.khatms.length === 1 ? 'khatm' : 'khatms'} completed, the last on ${format(fromKey(progress.khatms.at(-1).completedOn), 'd MMM yyyy')}. Alhamdulillah.`
              : 'Every juz is a step. There is no hurry.'}
          </p>
        </Card>
      </div>

      <Card>
        <SectionTitle icon="Target" sub="Mark a juz when you finish it, here or in a log entry.">
          Juz grid
        </SectionTitle>
        <JuzGrid progress={progress} today={today} />
      </Card>

      <Card>
        <SectionTitle icon="CalendarDays">Your readings</SectionTitle>
        {!logs.length && <p className="text-sm text-muted">Nothing here yet. Even three ayahs is a beautiful start.</p>}
        <ul className="flex flex-col gap-2">
          {logs.slice(0, 40).map((q) =>
            editing === q.id ? (
              <li key={q.id} className="rounded-2xl border border-line p-3">
                <LogForm initial={{ ...empty(q.date), ...q, note: q.note || '' }} onDone={() => setEditing(null)} />
              </li>
            ) : (
              <li key={q.id} className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{format(fromKey(q.date), 'EEE d MMM')}</p>
                  <p className="text-sm">{describe(q)}</p>
                  {q.note && <p className="mt-1 text-sm italic">“{q.note}”</p>}
                </div>
                <button type="button" className="min-h-11 min-w-11 rounded-full text-ink hover:bg-line" onClick={() => setEditing(q.id)} aria-label="Edit this reading">
                  <Icon name="Pencil" size={16} />
                </button>
                <button type="button" className="min-h-11 min-w-11 rounded-full text-muted hover:bg-line" onClick={() => useStore.getState().remove('quranLog', q.id, { label: 'Reading removed' })} aria-label="Remove this reading">
                  <Icon name="X" size={16} />
                </button>
              </li>
            )
          )}
        </ul>
      </Card>
    </div>
  );
}
