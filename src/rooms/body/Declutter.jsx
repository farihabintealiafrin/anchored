import { useMemo, useState } from 'react';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { toast } from '../../components/ui/toastStore.js';
import { newId } from '../../lib/ids.js';
import { TIDY_AREAS } from '../../data/seed/home.js';
import { tidyJobs } from '../../store/selectors/home.js';
import { useMind, SectionTitle, IconButton, EditSheet, chip } from '../mind/shared.jsx';

const s = () => useStore.getState();
const REPEATS = [
  { value: '', label: 'Just once' },
  { value: 'weekly', label: 'Every week' },
  { value: 'monthly', label: 'Every month' },
  { value: 'quarterly', label: 'Every few months' },
];
const repeatLabel = (v) => REPEATS.find((r) => r.value === (v || ''))?.label || '';
const fields = [
  { key: 'title', label: 'The job', wide: true },
  { key: 'area', label: 'Area', type: 'select', options: TIDY_AREAS },
  { key: 'repeat', label: 'Comes back', type: 'select', options: REPEATS },
  { key: 'howTo', label: 'How to do it (a reminder to yourself)', type: 'textarea', rows: 2 },
  { key: 'notes', label: 'Notes', type: 'textarea', rows: 3 },
];

/** Turns pasted lines into steps. */
export const stepsFrom = (text) =>
  String(text || '')
    .split('\n')
    .map((t) => t.replace(/^\s*(?:[-*•]|\d+[.)]|\[[ x]\])\s*/i, '').trim())
    .filter(Boolean)
    .map((text) => ({ id: newId(), text, done: false }));

/** Sends one step to Today's list, so it can sit in her plan for the day. */
export function stepToToday(job, step, today) {
  s().add('task', { title: `${job.title}: ${step.text}`, list: 'today', date: today, done: false, tidyJobId: job.id });
  toast({ message: 'Added to Today. One step is plenty.' });
}

function Step({ job, step, today }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(step.text);
  const setSteps = (fn) => s().update('tidyJob', job.id, { steps: fn(job.steps || []) });
  if (editing) {
    return (
      <li>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) setSteps((list) => list.map((x) => (x.id === step.id ? { ...x, text: text.trim() } : x)));
            setEditing(false);
          }}
        >
          <label htmlFor={`step-${step.id}`} className="sr-only">
            Rename this step
          </label>
          <input id={`step-${step.id}`} autoFocus className={`${inputClass} min-w-0 flex-1 text-sm`} value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" variant="soft">
            Save
          </Button>
        </form>
      </li>
    );
  }
  return (
    <li className="flex items-center gap-1">
      <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-sm">
        <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--accent)]" checked={!!step.done} onChange={(e) => setSteps((list) => list.map((x) => (x.id === step.id ? { ...x, done: e.target.checked } : x)))} />
        <span className={step.done ? 'line-through decoration-1 opacity-70' : ''}>{step.text}</span>
      </label>
      {!step.done && <IconButton icon="Sun" label={`Do “${step.text}” today`} onClick={() => stepToToday(job, step, today)} className="text-muted" />}
      <IconButton icon="Pencil" label={`Rename “${step.text}”`} onClick={() => (setText(step.text), setEditing(true))} className="text-muted" />
      <IconButton icon="X" label={`Remove “${step.text}”`} onClick={() => setSteps((list) => list.filter((x) => x.id !== step.id))} className="text-muted" />
    </li>
  );
}

function JobCard({ job }) {
  const { today } = useMind();
  const [adding, setAdding] = useState('');
  const [editing, setEditing] = useState(null);
  const { done, total, pct } = job.progress;
  const finished = total > 0 && done === total;
  const rounds = job.rounds || [];
  return (
    <li className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-widest text-muted">{[job.area, repeatLabel(job.repeat)].filter(Boolean).join(' · ')}</p>
          <p className="font-heading text-xl">{job.title || 'A job'}</p>
        </div>
        <IconButton icon="Pencil" label={`Edit ${job.title}`} onClick={() => setEditing({ ...job, steps: undefined, progress: undefined })} />
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${job.title}: ${done} of ${total} steps`}>
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-sm text-muted">
        {finished ? 'All done. That is a lighter space.' : total ? `${done} of ${total} steps` : 'No steps yet.'}
        {rounds.length ? ` · done ${rounds.length} ${rounds.length === 1 ? 'time' : 'times'} before, last on ${rounds.at(-1)}` : ''}
      </p>
      {job.howTo && <p className="rounded-xl bg-surface p-2 text-sm">{job.howTo}</p>}
      <ul className="flex flex-col">
        {(job.steps || []).map((st) => (
          <Step key={st.id} job={job} step={st} today={today} />
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const more = stepsFrom(adding);
          if (more.length) s().update('tidyJob', job.id, { steps: [...(job.steps || []), ...more] });
          setAdding('');
        }}
      >
        <label htmlFor={`add-step-${job.id}`} className="sr-only">
          Add a step to {job.title}
        </label>
        <input id={`add-step-${job.id}`} className={`${inputClass} min-w-0 flex-1 text-sm`} placeholder="Add a step" value={adding} onChange={(e) => setAdding(e.target.value)} />
        <Button type="submit" variant="soft" disabled={!adding.trim()}>
          Add
        </Button>
      </form>
      {done > 0 && (
        <div className="border-t border-line pt-2">
          <Button
            variant="quiet"
            onClick={() => {
              s().update('tidyJob', job.id, { steps: (job.steps || []).map((x) => ({ ...x, done: false })), rounds: finished ? [...rounds, today] : rounds });
              toast({ message: finished ? 'Fresh round ready. The same steps, unticked.' : 'All steps unticked.' });
            }}
          >
            <Icon name="RotateCcw" size={14} /> {finished ? 'Start a fresh round' : 'Untick all'}
          </Button>
        </div>
      )}
      {editing && <EditSheet collection="tidyJob" editing={editing} onClose={() => setEditing(null)} fields={fields} title="Edit job" removeLabel="Job removed" toRecord={({ progress: _p, steps: _s, ...d }) => d} />}
    </li>
  );
}

export default function Declutter() {
  const { collections } = useMind();
  const all = useMemo(() => tidyJobs(collections), [collections]);
  const [area, setArea] = useState('');
  const [adding, setAdding] = useState(null);
  const areas = TIDY_AREAS.filter((a) => all.some((j) => j.area === a));
  const list = area ? all.filter((j) => j.area === area) : all;
  const open = all.filter((j) => !(j.progress.total && j.progress.done === j.progress.total)).length;
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <SectionTitle
          icon="Eraser"
          sub="One home for life-admin and decluttering: tabs, photos, bookmarks, papers. Break each job into small steps and tick them off one at a time. The sun button sends a step to Today."
          action={
            <Button variant="soft" onClick={() => setAdding({ new: true, title: '', area: 'Digital', repeat: '', howTo: '', notes: '', stepsText: '' })}>
              <Icon name="Plus" size={16} /> Add a job
            </Button>
          }
        >
          Declutter & life admin
        </SectionTitle>
        <p className="text-sm text-muted">{all.length ? `${open} ${open === 1 ? 'job' : 'jobs'} in progress.` : ''}</p>
        {areas.length > 1 && (
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Show jobs from">
            <button type="button" aria-pressed={!area} className={chip(!area)} onClick={() => setArea('')}>
              All
            </button>
            {areas.map((a) => (
              <button key={a} type="button" aria-pressed={area === a} className={chip(area === a)} onClick={() => setArea(a)}>
                {a}
              </button>
            ))}
          </div>
        )}
      </Card>
      {!all.length && <p className="text-sm text-[color:var(--shell-muted)]">Nothing here yet. Want to add one small job?</p>}
      <ul className="grid gap-3 lg:grid-cols-2">
        {list.map((j) => (
          <JobCard key={j.id} job={j} />
        ))}
      </ul>
      <EditSheet
        collection="tidyJob"
        editing={adding}
        onClose={() => setAdding(null)}
        fields={[...fields.slice(0, 3), { key: 'stepsText', label: 'Steps (one per line)', type: 'textarea', rows: 4, placeholder: 'Chrome profile 1\nChrome profile 2' }, ...fields.slice(3)]}
        title="Add a job"
        toRecord={({ stepsText, ...d }) => ({ ...d, steps: stepsFrom(stepsText), rounds: [], order: Date.now() })}
      />
    </div>
  );
}
