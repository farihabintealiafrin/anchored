import { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { TEST_SECTIONS } from '../../data/seed/mind.js';
import { scoreTrend, latestScores, IELTS_BANDS, scoreStep, cleanScore, targetLabel, targetMin, testResults } from '../../store/selectors/mind.js';
import Modal from '../../components/ui/Modal.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { useMind, useLive, SectionTitle, Out, Countdown, IconButton, EditSheet } from './shared.jsx';

const APP_STATUSES = ['In use', 'Setting up', 'Paused', 'Done'];
const launcherFields = [
  { key: 'name', label: 'Name' },
  { key: 'url', label: 'Link', type: 'url', placeholder: 'https://' },
  { key: 'status', label: 'Status', type: 'select', options: APP_STATUSES },
  { key: 'nextDeadline', label: 'Next deadline', type: 'date' },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];

function Launchers() {
  const { collections, today } = useMind();
  const apps = useLive(collections, 'prepApp');
  const [editing, setEditing] = useState(null);
  return (
    <Card>
      <SectionTitle
        icon="Zap"
        sub="Your study tools, one tap away. Links open in a new tab."
        action={
          <Button variant="soft" onClick={() => setEditing({ new: true, name: '', url: '', status: 'In use', nextDeadline: '', notes: '', order: Date.now() })}>
            <Icon name="Plus" size={16} /> Add
          </Button>
        }
      >
        Prep & launchers
      </SectionTitle>
      {!apps.length && <p className="text-sm text-muted">Nothing here yet. Want to add one tool you use?</p>}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {apps.map((a) => (
          <li key={a.id} className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-4">
            <div className="flex items-start gap-2">
              <p className="min-w-0 flex-1 font-heading text-xl">{a.name || 'Untitled'}</p>
              <IconButton icon="Pencil" label={`Edit ${a.name}`} onClick={() => setEditing(a)} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold">{a.status || 'In use'}</span>
              {a.nextDeadline && <Countdown date={a.nextDeadline} today={today} />}
            </div>
            {a.notes && <p className="text-sm text-muted">{a.notes}</p>}
            {a.url ? (
              <Out href={a.url}>Open</Out>
            ) : (
              <button type="button" className="w-fit text-sm text-muted underline underline-offset-4" onClick={() => setEditing(a)}>
                Add the link
              </button>
            )}
          </li>
        ))}
      </ul>
      <EditSheet collection="prepApp" editing={editing} onClose={() => setEditing(null)} fields={launcherFields} title={editing?.new ? 'Add a launcher' : 'Edit launcher'} removeLabel="Launcher removed" />
    </Card>
  );
}

const SERIES = ['var(--accent)', 'var(--accent-2)', 'var(--muted)', 'var(--text)', 'var(--ring)'];

/** A score box: IELTS gets a half-band dropdown, other tests a number with their own step. */
function ScoreInput({ test, id, label, value, onChange, placeholder = '—', className = '' }) {
  if (test === 'IELTS') {
    return (
      <select id={id} aria-label={label} className={`${inputClass} ${className}`} value={value === '' || value == null ? '' : String(value)} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}>
        <option value="">{placeholder}</option>
        {IELTS_BANDS.slice()
          .reverse()
          .map((b) => (
            <option key={b} value={String(b)}>
              {b.toFixed(1)}
            </option>
          ))}
      </select>
    );
  }
  return <input id={id} aria-label={label} type="number" step={scoreStep(test)} inputMode="decimal" placeholder={placeholder} className={`${inputClass} ${className}`} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
}

/** Exam date, targets (an exact score or a range) and notes. */
function PlanEditor({ plan, sections, onClose }) {
  const [d, setD] = useState(() => ({
    examDate: plan.examDate || '',
    notes: plan.notes || '',
    targets: Object.fromEntries(
      sections.map((sec) => {
        const t = plan.targets?.[sec];
        const range = t && typeof t === 'object';
        return [sec, { range, min: range ? t.min ?? '' : t ?? '', max: range ? t.max ?? '' : '' }];
      })
    ),
  }));
  const setT = (sec, patch) => setD((x) => ({ ...x, targets: { ...x.targets, [sec]: { ...x.targets[sec], ...patch } } }));
  const save = () => {
    const targets = {};
    for (const [sec, t] of Object.entries(d.targets)) {
      const min = cleanScore(t.min, plan.test);
      const max = cleanScore(t.max, plan.test);
      if (t.range && min !== '' && max !== '') targets[sec] = { min: Math.min(min, max), max: Math.max(min, max) };
      else if (min !== '') targets[sec] = min;
      else if (max !== '') targets[sec] = max;
    }
    useStore.getState().update('testPlan', plan.id, { examDate: d.examDate, notes: d.notes, targets });
    onClose();
  };
  return (
    <Modal open onClose={onClose} title={`${plan.test} plan`} variant="sheet" wide>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className="flex max-w-xs flex-col gap-1 text-sm font-semibold">
          Exam date
          <input type="date" className={inputClass} value={d.examDate} onChange={(e) => setD((x) => ({ ...x, examDate: e.target.value }))} />
        </label>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-semibold">Targets</legend>
          <p className="text-xs text-muted">An exact score, or tick "Range" to aim for somewhere between two scores.</p>
          {sections.map((sec) => {
            const t = d.targets[sec];
            return (
              <div key={sec} className="grid grid-cols-[6.5rem_1fr] items-center gap-2 sm:grid-cols-[7rem_auto_1fr]">
                <span className="text-sm">{sec}</span>
                <label className="flex min-h-11 items-center gap-2 text-xs">
                  <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={t.range} onChange={(e) => setT(sec, { range: e.target.checked })} />
                  Range
                </label>
                <span className="col-span-2 flex items-center gap-2 sm:col-span-1">
                  <ScoreInput test={plan.test} label={t.range ? `${sec} target from` : `${sec} target`} value={t.min} onChange={(v) => setT(sec, { min: v })} className="!w-28" />
                  {t.range && (
                    <>
                      <span className="text-sm text-muted">to</span>
                      <ScoreInput test={plan.test} label={`${sec} target to`} value={t.max} onChange={(v) => setT(sec, { max: v })} className="!w-28" />
                    </>
                  )}
                </span>
              </div>
            );
          })}
        </fieldset>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Notes
          <textarea rows={3} className={inputClass} value={d.notes} onChange={(e) => setD((x) => ({ ...x, notes: e.target.value }))} />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Save</Button>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="quiet" className="ml-auto" onClick={() => (useStore.getState().remove('testPlan', plan.id, { label: 'Test plan removed' }), onClose())}>
            Remove
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Her real, official result: one score per section, on the day she sat it. */
function ResultForm({ plan, sections, today, onDone }) {
  const [r, setR] = useState({ date: plan.examDate && plan.examDate <= today ? plan.examDate : today, scores: {}, notes: '' });
  return (
    <form
      className="mt-2 flex flex-col gap-3 rounded-2xl bg-surface-2 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        const scores = Object.fromEntries(Object.entries(r.scores).map(([k, v]) => [k, cleanScore(v, plan.test)]).filter(([, v]) => v !== ''));
        if (!Object.keys(scores).length) return;
        useStore.getState().add('testResult', { testPlanId: plan.id, test: plan.test, date: r.date, scores, notes: r.notes.trim() });
        toast({ message: 'Your result is saved. Whatever it says, you showed up for it.' });
        onDone();
      }}
    >
      <label className="flex max-w-xs flex-col gap-1 text-sm font-semibold">
        Exam date
        <input type="date" className={inputClass} value={r.date} onChange={(e) => setR((x) => ({ ...x, date: e.target.value }))} />
      </label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {sections.map((sec) => (
          <label key={sec} className="flex flex-col gap-1 text-xs font-semibold">
            {sec}
            <ScoreInput test={plan.test} label={`Real ${sec} score`} value={r.scores[sec] ?? ''} onChange={(v) => setR((x) => ({ ...x, scores: { ...x.scores, [sec]: v } }))} />
          </label>
        ))}
      </div>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Notes (optional)
        <input className={inputClass} placeholder="e.g. test centre, what felt easy or hard" value={r.notes} onChange={(e) => setR((x) => ({ ...x, notes: e.target.value }))} />
      </label>
      <div className="flex gap-2">
        <Button type="submit">Save my result</Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function TestCard({ plan }) {
  const { collections, today } = useMind();
  const sections = TEST_SECTIONS[plan.test] || ['Score'];
  const [editing, setEditing] = useState(false);
  const [addingResult, setAddingResult] = useState(false);
  const [entry, setEntry] = useState({ date: today, section: sections[0], score: '', source: '' });
  const trend = useMemo(() => scoreTrend(collections, plan.id), [collections, plan.id]);
  const latest = useMemo(() => latestScores(collections, plan.id), [collections, plan.id]);
  const results = useMemo(() => testResults(collections, plan.id), [collections, plan.id]);
  const real = results[0];
  const shown = sections.filter((s) => trend.rows.some((r) => r.section === s));
  const s = useStore.getState;

  return (
    <Card>
      <SectionTitle icon="Target" action={<IconButton icon="Pencil" label={`Edit ${plan.test} plan`} onClick={() => setEditing(true)} />}>
        {plan.test}
      </SectionTitle>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Countdown date={plan.examDate} today={today} />
        {!plan.examDate && <span className="text-sm text-muted">Add your exam date when you book it.</span>}
      </div>
      <ul className="mb-3 flex flex-wrap gap-2 text-sm">
        {sections.map((sec) => {
          const t = plan.targets?.[sec];
          const got = real?.scores?.[sec];
          const reached = got != null && targetMin(t) != null && got >= targetMin(t);
          return (
            <li key={sec} className="rounded-xl bg-surface-2 px-3 py-2">
              <span className="block text-xs text-muted">{sec}</span>
              {got != null && (
                <span className="block">
                  <strong>{got}</strong> <span className="text-xs text-muted">real{reached ? ' · target reached' : ''}</span>
                </span>
              )}
              <span className="block">
                <span className={got != null ? 'text-xs text-muted' : ''}>{got != null ? 'practice ' : ''}</span>
                {got == null && <strong>{latest[sec]?.score ?? '—'}</strong>}
                {got != null && <span className="text-xs text-muted">{latest[sec]?.score ?? '—'}</span>}
                <span className="text-muted"> / target {targetLabel(t)}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <section aria-label={`${plan.test} real results`} className="mb-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="flex-1 text-sm font-semibold">My real results</h3>
          {!addingResult && (
            <Button variant="soft" onClick={() => setAddingResult(true)}>
              <Icon name="Award" size={16} /> Add my result
            </Button>
          )}
        </div>
        {addingResult && <ResultForm plan={plan} sections={sections} today={today} onDone={() => setAddingResult(false)} />}
        {!results.length && !addingResult && <p className="text-sm text-muted">When you get your official scores, keep them here next to your targets.</p>}
        <ul className="mt-2 flex flex-col gap-2">
          {results.map((r) => (
            <li key={r.id} className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-muted">{r.date}</span>
                <span className="block">{sections.filter((sec) => r.scores?.[sec] != null).map((sec) => `${sec} ${r.scores[sec]}`).join(' · ')}</span>
                {r.notes && <span className="block text-muted">{r.notes}</span>}
              </span>
              <IconButton icon="X" label={`Remove the result from ${r.date}`} onClick={() => s().remove('testResult', r.id, { label: 'Result removed' })} />
            </li>
          ))}
        </ul>
      </section>
      {shown.length > 0 ? (
        <div className="h-48" role="img" aria-label={`${plan.test} practice scores over time`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend.points} margin={{ left: -20, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} tickLine={false} />
              <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
              <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' }} />
              {shown.length > 1 && <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text)' }} />}
              {shown.map((sec, i) => (
                <Line key={sec} type="monotone" dataKey={sec} stroke={SERIES[i % SERIES.length]} strokeWidth={2} dot={{ r: 4 }} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="text-sm text-muted">No practice scores yet. The first one is just a starting point.</p>
      )}
      <form
        className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[9rem_1fr_6rem_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          const score = cleanScore(entry.score, plan.test);
          if (score === '') return;
          s().add('practiceScore', { testPlanId: plan.id, date: entry.date, section: entry.section, score, source: entry.source.trim() });
          setEntry((x) => ({ ...x, score: '', source: '' }));
        }}
      >
        <input type="date" aria-label="Practice date" className={inputClass} value={entry.date} onChange={(e) => setEntry((x) => ({ ...x, date: e.target.value }))} />
        <select aria-label="Section" className={inputClass} value={entry.section} onChange={(e) => setEntry((x) => ({ ...x, section: e.target.value }))}>
          {sections.map((sec) => (
            <option key={sec}>{sec}</option>
          ))}
        </select>
        <ScoreInput test={plan.test} label="Score" placeholder="Score" value={entry.score} onChange={(v) => setEntry((x) => ({ ...x, score: v }))} />
        <Button type="submit">Log</Button>
      </form>
      {editing && <PlanEditor plan={plan} sections={sections} onClose={() => setEditing(false)} />}
    </Card>
  );
}

export default function Prep() {
  const { collections } = useMind();
  const plans = useLive(collections, 'testPlan');
  return (
    <div className="flex flex-col gap-4">
      <Launchers />
      <h2 className="font-heading text-2xl text-[color:var(--shell-text)]">Test countdowns</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        {plans.map((p) => (
          <TestCard key={p.id} plan={p} />
        ))}
      </div>
    </div>
  );
}
