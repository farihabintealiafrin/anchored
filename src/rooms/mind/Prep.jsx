import { useId, useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts';
import Fold from '../../components/ui/Fold.jsx';
import TagInput from '../../components/ui/TagInput.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { TEST_SECTIONS } from '../../data/seed/mind.js';
import { scoreTrend, latestScores, IELTS_BANDS, scoreStep, cleanScore, targetLabel, targetMin, testResults, examFields, examLists } from '../../store/selectors/mind.js';
import Modal from '../../components/ui/Modal.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { useMind, useLive, Out, Countdown, IconButton, EditSheet } from './shared.jsx';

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
    <Fold
      name="mind-launchers"
      title="Prep & launchers"
      icon="Zap"
      sub="Your study tools, one tap away. Links open in a new tab."
      summary={`${apps.length} tool${apps.length === 1 ? '' : 's'}`}
      action={
        <Button variant="soft" onClick={() => setEditing({ new: true, name: '', url: '', status: 'In use', nextDeadline: '', notes: '', order: Date.now() })}>
          <Icon name="Plus" size={16} /> Add
        </Button>
      }
    >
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
              <button type="button" className="min-h-11 w-fit text-sm text-muted underline underline-offset-4" onClick={() => setEditing(a)}>
                Add the link
              </button>
            )}
          </li>
        ))}
      </ul>
      <EditSheet collection="prepApp" editing={editing} onClose={() => setEditing(null)} fields={launcherFields} title={editing?.new ? 'Add a launcher' : 'Edit launcher'} removeLabel="Launcher removed" />
    </Fold>
  );
}


const tipStyle = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' };
const blankScore = (v) => v === '' || v == null;

/** A score box: IELTS gets a half-band dropdown, any other exam a plain number. */
function ScoreInput({ test, id, label, value, onChange, placeholder = '—', className = '' }) {
  if (test === 'IELTS') {
    return (
      <select id={id} aria-label={label} className={`${inputClass} ${className}`} value={blankScore(value) ? '' : String(value)} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}>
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

const targetDraft = (t) => {
  const range = !!t && typeof t === 'object';
  return { range, min: range ? t.min ?? '' : t ?? '', max: range ? t.max ?? '' : '' };
};

/** Add a new exam, or edit one: name, date, score parts, targets, notes and an optional final score. */
function ExamEditor({ plan, onClose }) {
  const isNew = !plan.id;
  const partsId = useId();
  const [d, setD] = useState(() => ({
    test: plan.test || '',
    examDate: plan.examDate || '',
    fields: isNew ? ['Total'] : examFields(plan, TEST_SECTIONS),
    targets: plan.targets || {},
    notes: plan.notes || '',
    finalScore: plan.finalScore ?? '',
  }));
  const [drafts, setDrafts] = useState(() => Object.fromEntries(Object.entries(plan.targets || {}).map(([k, t]) => [k, targetDraft(t)])));
  const tOf = (f) => drafts[f] || targetDraft(undefined);
  const setT = (f, patch) => setDrafts((x) => ({ ...x, [f]: { ...tOf(f), ...patch } }));
  const name = d.test.trim();

  const save = () => {
    if (!name) return;
    const fields = d.fields.length ? d.fields : ['Total'];
    const targets = {};
    for (const f of fields) {
      const t = tOf(f);
      const min = cleanScore(t.min, name);
      const max = cleanScore(t.max, name);
      if (t.range && min !== '' && max !== '') targets[f] = { min: Math.min(min, max), max: Math.max(min, max) };
      else if (min !== '') targets[f] = min;
      else if (max !== '') targets[f] = max;
    }
    const patch = { test: name, examDate: d.examDate, scoreFields: fields, targets, notes: d.notes, finalScore: cleanScore(d.finalScore, name) };
    const st = useStore.getState();
    if (isNew) {
      st.add('testPlan', { ...patch, status: 'active', order: Date.now() });
      toast({ message: `${name} is on your list. One mock at a time.` });
    } else st.update('testPlan', plan.id, patch);
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={isNew ? 'Add an exam' : `Edit ${plan.test}`} variant="sheet" wide>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Exam name
            <input required className={inputClass} placeholder="e.g. GRE, NSU MSc, MITx DEDP" value={d.test} onChange={(e) => setD((x) => ({ ...x, test: e.target.value }))} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Exam date
            <input type="date" className={inputClass} value={d.examDate} onChange={(e) => setD((x) => ({ ...x, examDate: e.target.value }))} />
          </label>
        </div>
        <div className="flex flex-col gap-1 text-sm font-semibold">
          <label htmlFor={partsId}>Score parts</label>
          <span className="text-xs font-normal text-muted">The first one is your main score (e.g. Total). Add the parts you want to track, like Quant, Verbal, AWA.</span>
          <TagInput id={partsId} label="Score parts" value={d.fields} onChange={(fields) => setD((x) => ({ ...x, fields }))} suggestions={['Total', 'Overall', 'Quant', 'Verbal', 'AWA', 'Listening', 'Reading', 'Writing', 'Speaking']} />
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-semibold">Targets</legend>
          <p className="text-xs text-muted">An exact score, or tick "Range" to aim for somewhere between two scores. Leave any part empty.</p>
          {d.fields.map((f) => {
            const t = tOf(f);
            return (
              <div key={f} className="grid grid-cols-[6.5rem_1fr] items-center gap-2 sm:grid-cols-[7rem_auto_1fr]">
                <span className="truncate text-sm">{f}</span>
                <label className="flex min-h-11 items-center gap-2 text-xs">
                  <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={t.range} onChange={(e) => setT(f, { range: e.target.checked })} />
                  Range
                </label>
                <span className="col-span-2 flex items-center gap-2 sm:col-span-1">
                  <ScoreInput test={name} label={t.range ? `${f} target from` : `${f} target`} value={t.min} onChange={(v) => setT(f, { min: v })} className="!w-28" />
                  {t.range && (
                    <>
                      <span className="text-sm text-muted">to</span>
                      <ScoreInput test={name} label={`${f} target to`} value={t.max} onChange={(v) => setT(f, { max: v })} className="!w-28" />
                    </>
                  )}
                </span>
              </div>
            );
          })}
        </fieldset>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Notes
          <textarea rows={3} className={inputClass} placeholder="e.g. GregMat week 3, the plan for this month" value={d.notes} onChange={(e) => setD((x) => ({ ...x, notes: e.target.value }))} />
        </label>
        {!isNew && (
          <label className="flex max-w-xs flex-col gap-1 text-sm font-semibold">
            Final score (optional)
            <span className="text-xs font-normal text-muted">Left empty, your real result is used.</span>
            <ScoreInput test={name} label="Final score" value={d.finalScore} onChange={(v) => setD((x) => ({ ...x, finalScore: v }))} />
          </label>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit">{isNew ? 'Add exam' : 'Save'}</Button>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          {!isNew && (
            <Button variant="quiet" className="ml-auto" onClick={() => (useStore.getState().remove('testPlan', plan.id, { label: 'Exam removed' }), onClose())}>
              Remove
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}

/** Her real, official result: one score per part, on the day she sat it. */
function ResultForm({ plan, fields, today, onDone }) {
  const [r, setR] = useState({ date: plan.examDate && plan.examDate <= today ? plan.examDate : today, scores: {}, notes: '' });
  return (
    <form
      className="mt-2 flex flex-col gap-3 rounded-2xl bg-surface-2 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        const scores = Object.fromEntries(Object.entries(r.scores).map(([k, v]) => [k, cleanScore(v, plan.test)]).filter(([, v]) => v !== ''));
        if (!Object.keys(scores).length) return;
        const st = useStore.getState();
        st.add('testResult', { testPlanId: plan.id, test: plan.test, date: r.date, scores, notes: r.notes.trim() });
        // It stays where it is until she chooses Archive.
        if (!plan.status) st.update('testPlan', plan.id, { status: 'active' });
        toast({ message: 'Your result is saved. Whatever it says, you showed up for it.' });
        onDone();
      }}
    >
      <label className="flex max-w-xs flex-col gap-1 text-sm font-semibold">
        Exam date
        <input type="date" className={inputClass} value={r.date} onChange={(e) => setR((x) => ({ ...x, date: e.target.value }))} />
      </label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {fields.map((f) => (
          <label key={f} className="flex flex-col gap-1 text-xs font-semibold">
            {f}
            <ScoreInput test={plan.test} label={`Real ${f} score`} value={r.scores[f] ?? ''} onChange={(v) => setR((x) => ({ ...x, scores: { ...x.scores, [f]: v } }))} />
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

/** Log (or fix) one mock: date, source, a score per part and what she took from it. */
function MockForm({ plan, fields, today, mock, onDone }) {
  const [m, setM] = useState(() => ({ date: mock?.date || today, source: mock?.source || '', scores: { ...(mock?.scores || {}) }, takeaways: mock?.takeaways || '' }));
  return (
    <form
      aria-label={`Log a ${plan.test} mock`}
      className="mt-2 flex flex-col gap-3 rounded-2xl bg-surface-2 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        const scores = Object.fromEntries(Object.entries(m.scores).map(([k, v]) => [k, cleanScore(v, plan.test)]).filter(([, v]) => v !== ''));
        if (!Object.keys(scores).length) return toast({ message: 'Add at least one score, then save.' });
        const rec = { testPlanId: plan.id, date: m.date, source: m.source.trim(), scores, takeaways: m.takeaways.trim() };
        if (mock) useStore.getState().update('practiceScore', mock.id, rec);
        else {
          useStore.getState().add('practiceScore', rec);
          toast({ message: 'Mock logged. Every one teaches you something.' });
        }
        onDone();
      }}
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs font-semibold">
          Date
          <input type="date" className={inputClass} value={m.date} onChange={(e) => setM((x) => ({ ...x, date: e.target.value }))} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold">
          Source
          <input className={inputClass} placeholder="e.g. ETS PowerPrep, GregMat" value={m.source} onChange={(e) => setM((x) => ({ ...x, source: e.target.value }))} />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {fields.map((f) => (
          <label key={f} className="flex flex-col gap-1 text-xs font-semibold">
            {f}
            <ScoreInput test={plan.test} label={`Mock ${f} score`} value={m.scores[f] ?? ''} onChange={(v) => setM((x) => ({ ...x, scores: { ...x.scores, [f]: v } }))} />
          </label>
        ))}
      </div>
      <label className="flex flex-col gap-1 text-xs font-semibold">
        Takeaways
        <textarea rows={2} className={inputClass} placeholder="What went well, what to practise next" value={m.takeaways} onChange={(e) => setM((x) => ({ ...x, takeaways: e.target.value }))} />
      </label>
      <div className="flex gap-2">
        <Button type="submit">{mock ? 'Save' : 'Log mock'}</Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** One line at a time (parts have different scales), with the target as a faint line. */
function TrendChart({ plan, fields, trend }) {
  const withData = fields.filter((f) => trend.parts.includes(f)).concat(trend.parts.filter((p) => !fields.includes(p)));
  const [picked, setPicked] = useState(null);
  const part = withData.includes(picked) ? picked : withData[0];
  const points = trend.points.filter((p) => !blankScore(p[part]));
  if (!part || !points.length) return <p className="text-sm text-muted">No mocks yet. The first one is just a starting point.</p>;
  const target = targetMin(plan.targets?.[part]);
  return (
    <div>
      {withData.length > 1 && (
        <div role="group" aria-label="Which score to show" className="mb-2 flex flex-wrap gap-2">
          {withData.map((f) => (
            <button key={f} type="button" aria-pressed={f === part} onClick={() => setPicked(f)} className={`min-h-11 rounded-full px-3 text-sm font-semibold ${f === part ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink'}`}>
              {f}
            </button>
          ))}
        </div>
      )}
      <div className="h-48" role="img" aria-label={`${plan.test} ${part} mock scores: ${points.map((p) => `${p.label} ${p[part]}`).join(', ')}`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ left: -20, right: 12, top: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} tickLine={false} />
            <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
            <Tooltip contentStyle={tipStyle} formatter={(v) => [v, part]} labelFormatter={(l, p) => [l, p?.[0]?.payload?.source].filter(Boolean).join(' · ')} />
            {Number.isFinite(target) && <ReferenceLine y={target} stroke="var(--muted)" strokeDasharray="4 4" label={{ value: 'target', position: 'insideTopRight', fill: 'var(--muted)', fontSize: 11 }} ifOverflow="extendDomain" />}
            <Line type="monotone" dataKey={part} stroke="var(--accent)" strokeWidth={2} dot={{ r: 4 }} connectNulls isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function ExamCard({ plan, archived = false }) {
  const { collections, today } = useMind();
  const fields = examFields(plan, TEST_SECTIONS);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(null); // 'result' | 'mock' | a mock to edit
  const trend = useMemo(() => scoreTrend(collections, plan.id), [collections, plan.id]);
  const latest = useMemo(() => latestScores(collections, plan.id), [collections, plan.id]);
  const results = useMemo(() => testResults(collections, plan.id), [collections, plan.id]);
  const real = results[0];
  const s = useStore.getState;
  const main = fields[0];
  const archive = () => {
    s().update('testPlan', plan.id, { status: 'archived' });
    toast({ message: `${plan.test} moved to Completed exams. Well done for seeing it through.` });
  };
  const bringBack = () => s().update('testPlan', plan.id, { status: 'active' });

  const body = (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {!archived && <Countdown date={plan.examDate} today={today} />}
        {!archived && !plan.examDate && <span className="text-sm text-muted">Add your exam date when you book it.</span>}
        {plan.notes && <p className="w-full whitespace-pre-line text-sm text-muted">{plan.notes}</p>}
      </div>
      <ul className="mb-3 flex flex-wrap gap-2 text-sm">
        {fields.map((f) => {
          const t = plan.targets?.[f];
          const got = real?.scores?.[f];
          const reached = got != null && targetMin(t) != null && got >= targetMin(t);
          return (
            <li key={f} className="rounded-xl bg-surface-2 px-3 py-2">
              <span className="block text-xs text-muted">{f}</span>
              {got != null && (
                <span className="block">
                  <strong>{got}</strong> <span className="text-xs text-muted">real{reached ? ' · target reached' : ''}</span>
                </span>
              )}
              <span className="block">
                {got == null ? <strong>{latest[f]?.score ?? '—'}</strong> : <span className="text-xs text-muted">mock {latest[f]?.score ?? '—'}</span>}
                <span className="text-muted"> / target {targetLabel(t)}</span>
              </span>
            </li>
          );
        })}
      </ul>

      <TrendChart plan={plan} fields={fields} trend={trend} />
      {adding === 'mock' || (adding && typeof adding === 'object') ? (
        <MockForm plan={plan} fields={fields} today={today} mock={typeof adding === 'object' ? adding : null} onDone={() => setAdding(null)} />
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="soft" onClick={() => setAdding('mock')}>
            <Icon name="Plus" size={16} /> Log a mock
          </Button>
          {adding !== 'result' && (
            <Button variant="ghost" onClick={() => setAdding('result')}>
              <Icon name="Award" size={16} /> Add my real result
            </Button>
          )}
        </div>
      )}
      {adding === 'result' && <ResultForm plan={plan} fields={fields} today={today} onDone={() => setAdding(null)} />}

      <Fold name={`exam-mocks-${plan.id}`} card={false} headingLevel={3} defaultOpen={false} title="Mock log" summary={trend.mocks.length ? `${trend.mocks.length} mock${trend.mocks.length === 1 ? '' : 's'}, newest first` : 'No mocks yet'} className="mt-3">
        {!trend.mocks.length && <p className="text-sm text-muted">Nothing here yet. Your first mock is just a starting point.</p>}
        <ul className="flex flex-col gap-2">
          {trend.mocks
            .slice()
            .reverse()
            .map((m) => (
              <li key={m.id} className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-muted">{[m.date, m.source].filter(Boolean).join(' · ')}</span>
                  <span className="block">{Object.entries(m.scores).map(([k, v]) => `${k} ${v}`).join(' · ')}</span>
                  {m.takeaways && <span className="block whitespace-pre-line text-muted">{m.takeaways}</span>}
                </span>
                {!m.legacy && <IconButton icon="Pencil" label={`Edit the mock from ${m.date}`} onClick={() => setAdding(m)} />}
                <IconButton icon="X" label={`Remove the mock from ${m.date}`} onClick={() => m.ids.forEach((id) => s().remove('practiceScore', id, { label: 'Mock removed' }))} />
              </li>
            ))}
        </ul>
      </Fold>

      <Fold name={`exam-results-${plan.id}`} card={false} headingLevel={3} defaultOpen={!!results.length} title="My real results" summary={results.length ? `${results.length} saved` : 'None yet'} className="mt-3">
        {!results.length && <p className="text-sm text-muted">When you get your official scores, keep them here next to your targets.</p>}
        <ul className="flex flex-col gap-2">
          {results.map((r) => (
            <li key={r.id} className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-muted">{r.date}</span>
                <span className="block">{Object.entries(r.scores || {}).map(([k, v]) => `${k} ${v}`).join(' · ')}</span>
                {r.notes && <span className="block text-muted">{r.notes}</span>}
              </span>
              <IconButton icon="X" label={`Remove the result from ${r.date}`} onClick={() => s().remove('testResult', r.id, { label: 'Result removed' })} />
            </li>
          ))}
        </ul>
      </Fold>
      {editing && <ExamEditor plan={plan} onClose={() => setEditing(false)} />}
    </>
  );

  if (archived)
    return (
      <div className="mt-2 rounded-2xl border border-line p-3">
        <div className="mb-2 flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={() => setEditing(true)}>
            <Icon name="Pencil" size={16} /> Edit
          </Button>
          <Button variant="soft" onClick={bringBack}>
            <Icon name="RotateCcw" size={16} /> Bring back
          </Button>
        </div>
        {body}
      </div>
    );

  const latestMain = latest[main]?.score;
  return (
    <Fold
      name={`exam-${plan.id}`}
      title={plan.test || 'Untitled exam'}
      icon="Target"
      summary={[plan.examDate ? `Exam ${plan.examDate}` : 'No date yet', latestMain != null ? `latest ${main} ${latestMain}` : null, `target ${targetLabel(plan.targets?.[main])}`].filter(Boolean).join(' · ')}
      action={
        <div className="flex gap-1">
          <IconButton icon="Pencil" label={`Edit ${plan.test}`} onClick={() => setEditing(true)} />
          <Button variant="ghost" onClick={archive} aria-label={`Archive ${plan.test}`}>
            <Icon name="Archive" size={16} /> Archive
          </Button>
        </div>
      }
    >
      {body}
    </Fold>
  );
}

/** Finished exams, out of the way: just the name, final score and date. */
function CompletedExams({ list }) {
  const [open, setOpen] = useState(null);
  if (!list.length) return null;
  return (
    <Fold name="mind-completed-exams" title="Completed exams" icon="Archive" defaultOpen={false} summary={list.map((x) => `${x.plan.test}${x.score != null ? ` ${x.score}` : ''}`).join(' · ')}>
      <ul className="flex flex-col gap-2">
        {list.map(({ plan, score, date }) => (
          <li key={plan.id} className="rounded-2xl bg-surface-2 p-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="min-w-0 flex-1 font-semibold">{plan.test}</span>
              <span className="text-sm">
                {score != null ? (
                  <>
                    Final <strong>{plan.test === 'IELTS' ? Number(score).toFixed(1) : score}</strong>
                  </>
                ) : (
                  <span className="text-muted">No final score</span>
                )}
              </span>
              {date && <span className="text-sm text-muted">{date}</span>}
              <button type="button" aria-expanded={open === plan.id} onClick={() => setOpen(open === plan.id ? null : plan.id)} className="min-h-11 rounded-full px-3 text-sm font-semibold underline underline-offset-4">
                {open === plan.id ? 'Hide details' : 'Details'}
              </button>
            </div>
            {open === plan.id && <ExamCard plan={plan} archived />}
          </li>
        ))}
      </ul>
    </Fold>
  );
}

export default function Prep() {
  const { collections } = useMind();
  const { active, archived } = useMemo(() => examLists(collections, TEST_SECTIONS), [collections]);
  const [adding, setAdding] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <Launchers />
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="flex-1 font-heading text-2xl text-[color:var(--shell-text)]">My Exams</h2>
        <Button onClick={() => setAdding(true)}>
          <Icon name="Plus" size={16} /> Add exam
        </Button>
      </div>
      {!active.length && <p className="text-sm text-[color:var(--shell-muted)]">Nothing here yet. Add the next exam you're working towards whenever you're ready.</p>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {active.map((p) => (
          <ExamCard key={p.id} plan={p} />
        ))}
      </div>
      <CompletedExams list={archived} />
      {adding && <ExamEditor plan={{}} onClose={() => setAdding(false)} />}
    </div>
  );
}
