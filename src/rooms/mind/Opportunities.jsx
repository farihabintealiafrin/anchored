import { useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import RecordForm from '../../components/ui/RecordForm.jsx';
import Fold from '../../components/ui/Fold.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { useStore } from '../../store/index.js';
import { keyedId } from '../../lib/ids.js';
import { makeRecord, patchRecord, nowIso } from '../../store/records.js';
import { dareFromIdea } from '../../store/selectors/courage.js';
import {
  OPP_TYPES, OPP_STATUSES, DATE_STATUSES, typeOf, dateStatusLabel, monthLabel, thisMonth, yearPlan, shortlist, rerank, opportunitiesBy,
  stepsFor, nextDateFor, watchOuts, needsCheck, stepDocs, planSummary, planImport, planProblem, isShortlisted, cardFor, withCard, OUTCOMES,
} from '../../store/selectors/opportunities.js';
import { useMind, SectionTitle, Countdown, IconButton, chip } from './shared.jsx';
import { docProgress } from '../../store/selectors/mind.js';
import { useSettings } from '../../store/hooks.js';
import { TIERS, stepTier, isResting } from '../../store/selectors/plan.js';
import { TierPill, DriveLinks, QuietNote, BurnoutCard, WeekPlanCard, PlanSettings, SheetRefresh, downloadForSheet } from './PlanTools.jsx';

const VIEWS = [
  { id: 'month', label: 'This month' },
  { id: 'year', label: 'Year plan' },
  { id: 'shortlist', label: 'Shortlist' },
  { id: 'all', label: 'All opportunities' },
];

const urls = (text) => String(text || '').split(/\s+/).filter((u) => /^https?:\/\//.test(u));
const nice = (d) => (d ? format(parseISO(d), 'd MMM yyyy') : '');
const s = () => useStore.getState();

const oppFields = [
  { key: 'title', label: 'Name' },
  { key: 'type', label: 'Kind', type: 'select', options: OPP_TYPES.map((t) => ({ value: t.value, label: t.short })) },
  { key: 'status', label: 'Where I am with it', type: 'select', options: OPP_STATUSES },
  { key: 'tier', label: 'Tier', type: 'select', options: [{ value: '', label: 'No tier' }, ...TIERS.map((t) => ({ value: String(t.value), label: t.label }))] },
  { key: 'rank', label: 'Shortlist rank (leave empty if not on it)', type: 'number', step: 1 },
  { key: 'deadline', label: 'Deadline', type: 'date' },
  { key: 'dateStatus', label: 'How sure is that date?', type: 'select', options: DATE_STATUSES.map((d) => ({ value: d.value, label: d.label })) },
  { key: 'deadlineText', label: 'Deadline in words (e.g. "around early June")' },
  { key: 'checkedOn', label: 'Details checked on', type: 'date' },
  { key: 'where', label: 'Where and when' },
  { key: 'cost', label: 'Cost to me' },
  { key: 'why', label: 'Why it helps', type: 'textarea', rows: 2 },
  { key: 'covered', label: 'What is covered', type: 'textarea', rows: 2 },
  { key: 'fit', label: 'Fit for me', type: 'textarea', rows: 2 },
  { key: 'paperVersion', label: 'Which paper goes here (if any)' },
  { key: 'links', label: 'Links (one per line)', type: 'textarea', rows: 2 },
  { key: 'notes', label: 'Notes', type: 'textarea' },
  { key: 'watchOut', label: 'Watch-out (pinned at the top until cleared)', type: 'textarea', rows: 2 },
  { key: 'watchOutUntil', label: 'Watch-out ends on (optional)', type: 'date' },
];

function cleanOpp(d) {
  const rank = d.rank === '' || d.rank == null ? null : Math.max(1, Math.round(Number(d.rank)) || 1);
  return { ...d, rank, tier: Number(d.tier) || null, title: String(d.title || '').trim() || 'An opportunity' };
}

const stepFields = (opps) => [
  { key: 'text', label: 'What to do', wide: true },
  { key: 'date', label: 'By this day (optional)', type: 'date' },
  { key: 'month', label: 'Or sometime this month', type: 'month' },
  { key: 'when', label: 'Dates in words (e.g. "23 Jan – 1 Feb")' },
  { key: 'tier', label: 'Tier', type: 'select', options: [{ value: '', label: 'Same as its opportunity' }, ...TIERS.map((t) => ({ value: String(t.value), label: t.label }))] },
  { key: 'nextAction', label: 'Next action', wide: true },
  { key: 'opportunityId', label: 'Part of', type: 'select', options: [{ value: '', label: 'Nothing in particular' }, ...opps.map((o) => ({ value: o.id, label: o.title }))] },
  { key: 'dateBasis', label: 'Date basis (e.g. Confirmed, Estimate, 2026 pattern, Your target)' },
  { key: 'category', label: 'Area' },
  { key: 'expected', label: 'This date is last year’s pattern; check it when the new call is out', type: 'checkbox' },
  { key: 'notes', label: 'Notes', type: 'textarea', rows: 2 },
];

function cleanStep(d) {
  const month = d.month || (d.date ? d.date.slice(0, 7) : '');
  return { ...d, text: String(d.text || '').trim() || 'A small step', month, tier: Number(d.tier) || null, done: !!d.done };
}

/** One small, kind badge for how sure a date is. */
function DateBadge({ opp, today }) {
  if (!opp.dateStatus || opp.dateStatus === 'confirmed') {
    return opp.deadline ? <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs text-muted">Confirmed{opp.checkedOn ? ` · checked ${nice(opp.checkedOn)}` : ''}</span> : null;
  }
  const check = needsCheck(opp, today);
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs ${check ? 'bg-accent text-accent-ink font-semibold' : 'bg-surface-2 text-muted'}`}>
      {check ? 'Check the new call' : dateStatusLabel(opp.dateStatus)}
    </span>
  );
}

function StepRow({ step, opp, collections, today, onOpenOpp, onEdit }) {
  const docs = stepDocs(collections, step);
  const settings = useSettings();
  const tier = stepTier(step, collections.opportunity || {});
  const resting = isResting(tier, settings);
  const when = step.when || (step.date ? nice(step.date) : '');
  return (
    <li className="flex items-start gap-2 rounded-2xl bg-surface-2 p-2">
      <input
        type="checkbox"
        aria-label={`Done: ${step.text}`}
        className="mt-3 h-5 w-5 shrink-0 accent-[var(--accent)]"
        checked={!!step.done}
        onChange={(e) => s().update('opportunityStep', step.id, { done: e.target.checked, doneOn: e.target.checked ? today : null })}
      />
      <div className="min-w-0 flex-1 py-2">
        <p className={step.done ? 'text-muted line-through' : resting ? 'text-muted' : ''}>{step.text}</p>
        {step.nextAction && !step.done && <p className="text-sm text-muted">Next: {step.nextAction}</p>}
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          {when && (
            <span className="inline-flex items-center gap-1">
              <Icon name="CalendarDays" size={12} /> {when}
            </span>
          )}
          <TierPill tier={tier} resting={resting} />
          {step.sheetStatus && !step.done && <span>{step.sheetStatus}</span>}
          {step.dateBasis ? <span>{step.dateBasis}</span> : step.expected && <span>Last year’s date: check when the new call is out</span>}
          {opp && (
            <button type="button" className="min-h-11 underline underline-offset-4 hover:text-ink" onClick={() => onOpenOpp(opp.id)}>
              {opp.title}
            </button>
          )}
          {docs && docs.total > 0 && (
            <span>
              Documents ready: {docs.done} of {docs.total}
            </span>
          )}
        </p>
      </div>
      {!step.done && step.date && step.date >= today && <IconButton icon="Bell" label={`Remind me about: ${step.text}`} onClick={() => remindAbout(step, opp)} />}
      <IconButton icon="Pencil" label={`Edit: ${step.text}`} onClick={() => onEdit(step)} />
    </li>
  );
}

/** A one-time reminder at 9 AM on the step's day, through the reminders she already has. */
export function remindAbout(step, opp) {
  s().add('reminder', {
    title: step.text,
    time: '09:00',
    repeat: 'once',
    days: [],
    date: step.date,
    note: opp ? opp.title : '',
    about: { kind: 'opportunity', id: opp?.id || '' },
    enabled: true,
  });
  toast({ message: `I’ll remind you on ${nice(step.date)} at 9 AM. You can change it in Settings → Reminders.` });
}

function StepList({ steps, collections, today, onOpenOpp, onEdit, empty }) {
  if (!steps.length) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="flex flex-col gap-2">
      {steps.map((st) => (
        <StepRow key={st.id} step={st} opp={collections.opportunity?.[st.opportunityId]} collections={collections} today={today} onOpenOpp={onOpenOpp} onEdit={onEdit} />
      ))}
    </ul>
  );
}

function WatchOuts({ list, onOpenOpp }) {
  if (!list.length) return null;
  return (
    <Card>
      <SectionTitle icon="TriangleAlert" sub="Gentle reminders you asked to keep in sight.">
        Keep in mind
      </SectionTitle>
      <ul className="flex flex-col gap-2">
        {list.map((o) => (
          <li key={o.id} className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3 text-sm">
            <div className="min-w-0 flex-1">
              <p className="whitespace-pre-wrap">{o.watchOut}</p>
              <p className="mt-1 text-xs text-muted">
                <button type="button" className="min-h-11 underline underline-offset-4 hover:text-ink" onClick={() => onOpenOpp(o.id)}>
                  {o.title}
                </button>
                {o.watchOutUntil ? ` · until ${nice(o.watchOutUntil)}` : ''}
              </p>
            </div>
            <Button variant="quiet" onClick={() => s().update('opportunity', o.id, { watchOutCleared: true })}>
              Clear
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function OppCard({ opp, collections, today, onOpen, rankButtons }) {
  const next = nextDateFor(collections, opp, today);
  return (
    <li className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3">
      <div className="flex items-start gap-2">
        {isShortlisted(opp) && <span className="mt-1 flex h-8 min-w-8 items-center justify-center rounded-full bg-accent px-2 text-sm font-semibold text-accent-ink">{opp.rank}</span>}
        <button type="button" className="flex min-h-11 min-w-0 flex-1 flex-col items-start text-left" onClick={() => onOpen(opp.id)}>
          <span className="text-xs uppercase tracking-widest text-muted">{typeOf(opp.type).short}</span>
          <span className="font-semibold">{opp.title}</span>
          {opp.why && <span className="text-sm text-muted">{opp.why}</span>}
        </button>
        {rankButtons}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {next ? <Countdown date={next} today={today} /> : opp.deadlineText && <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">{opp.deadlineText}</span>}
        <TierPill tier={opp.tier} />
        <DateBadge opp={opp} today={today} />
        <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">{opp.status || 'Watching'}</span>
        {opp.cost && <span className="text-muted">Cost: {opp.cost}</span>}
      </div>
    </li>
  );
}

/** Starts a pipeline card for an opportunity, or links one she already has. */
export function startApplying(opp) {
  const st = s();
  const existing = cardFor(st.collections, opp) || (opp.applicationSeed && st.collections.application?.[st.seedIdFor('application', opp.applicationSeed)]);
  if (existing && !existing.deletedAt) {
    st.update('opportunity', opp.id, { applicationId: existing.id });
    if (!existing.opportunityId) st.update('application', existing.id, { opportunityId: opp.id });
    return { app: existing, isNew: false };
  }
  const kind = opp.type === 'job' ? 'job' : opp.type === 'funding' ? 'scholarship' : opp.type === 'school' ? 'school' : 'programme';
  const app = st.add('application', { name: opp.title, kind, stage: 'Preparing documents', deadline: opp.deadline || '', links: opp.links || '', notes: '', docs: {}, opportunityId: opp.id, order: Date.now() });
  st.update('opportunity', opp.id, { applicationId: app.id });
  return { app, isNew: true };
}

/**
 * Once an opportunity has an Applications card, its progress, deadline and checklist live there.
 * Here she sees them and can open the card; only the outcome is set on the opportunity.
 */
function CardLink({ app, opp }) {
  const { today } = useMind();
  const p = docProgress(app);
  const outcome = OUTCOMES.includes(opp.ownStatus) ? opp.ownStatus : '';
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-3 text-sm">
      <p>
        <span className="font-semibold">On your Applications board:</span> {app.stage || 'Researching'} · checklist {p.done} of {p.total}
      </p>
      <p className="text-muted">Its stage, deadline and checklist live on that card, so you only update them in one place.</p>
      <div className="flex flex-wrap items-end gap-3">
        {app.deadline && <Countdown date={app.deadline} today={today} />}
        <Link to={`/mind/applications?card=${app.id}`} className="inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4">
          Open its card <Icon name="ChevronRight" size={14} />
        </Link>
        <label className="ml-auto flex min-w-48 flex-col gap-1 font-semibold">
          How it ended
          <select className={inputClass} value={outcome} onChange={(e) => s().update('opportunity', opp.id, { status: e.target.value || 'Planning' })}>
            <option value="">Still going (follows the card)</option>
            {OUTCOMES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}

function OppDetail({ opp, onClose, onEditStep }) {
  const { collections, today } = useMind();
  const [editing, setEditing] = useState(false);
  const steps = useMemo(() => stepsFor(collections, opp.id), [collections, opp.id]);
  const app = opp.card;
  const raw = collections.opportunity?.[opp.id] || opp;
  const fields = app ? oppFields.filter((f) => !['status', 'deadline'].includes(f.key)) : oppFields;
  const course = opp.courseId && collections.course?.[opp.courseId];
  const facts = [
    ['Where and when', opp.where],
    ['Why it helps', opp.why],
    ['What is covered', opp.covered],
    ['Fit for me', opp.fit],
    ['Cost to me', opp.cost],
    ['Paper', opp.paperVersion],
    [app ? 'Deadline (from its card)' : 'Deadline', [opp.deadline && nice(opp.deadline), opp.deadlineText].filter(Boolean).join(' · ')],
  ].filter(([, v]) => v);
  return (
    <Modal open onClose={onClose} title={opp.title} variant="sheet" wide>
      {editing ? (
        <RecordForm
          fields={fields}
          initial={{ ...raw, rank: raw.rank ?? '', tier: raw.tier ? String(raw.tier) : '', dateStatus: raw.dateStatus || 'tba', watchOutUntil: raw.watchOutUntil || '', checkedOn: raw.checkedOn || '' }}
          onCancel={() => setEditing(false)}
          onSave={(d) => {
            const { id, collection, createdAt, updatedAt, deletedAt, ...rest } = d;
            s().update('opportunity', opp.id, cleanOpp(rest));
            setEditing(false);
          }}
          onRemove={() => (s().remove('opportunity', opp.id, { label: 'Opportunity removed' }), onClose())}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase tracking-widest text-muted">{typeOf(opp.type).short}</span>
            <DateBadge opp={opp} today={today} />
          </div>
          {needsCheck(opp, today) && (
            <div className="rounded-2xl bg-surface-2 p-3 text-sm">
              <p>This date is last year’s pattern and its month is close. Have a look at the new call when you can.</p>
              <Button variant="soft" className="mt-2" onClick={() => setEditing(true)}>
                I checked: update the date
              </Button>
            </div>
          )}
          {app ? (
            <CardLink app={app} opp={opp} />
          ) : (
            <label className="flex max-w-xs flex-col gap-1 text-sm font-semibold">
              Where I am with it
              <select className={inputClass} value={opp.status || 'Watching'} onChange={(e) => s().update('opportunity', opp.id, { status: e.target.value })}>
                {OPP_STATUSES.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          )}
          {facts.length > 0 && (
            <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
              {facts.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="font-semibold">{k}</dt>
                  <dd className="whitespace-pre-wrap">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {opp.watchOut && (
            <p className="whitespace-pre-wrap rounded-2xl bg-surface-2 p-3 text-sm">
              <Icon name="TriangleAlert" size={14} className="mr-1 text-accent" />
              {opp.watchOut}
            </p>
          )}
          {opp.notes && <p className="whitespace-pre-wrap rounded-2xl bg-surface-2 p-3 text-sm">{opp.notes}</p>}
          {opp.checkedOn && <p className="text-xs text-muted">Details checked on {format(parseISO(opp.checkedOn), 'd MMMM yyyy')}. Calls change every year, so check the official page before relying on a date.</p>}
          {urls(opp.links).length > 0 && (
            <ul className="flex flex-col gap-1 text-sm">
              {urls(opp.links).map((u) => (
                <li key={u}>
                  <a href={u} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 break-all underline underline-offset-4">
                    {u.replace(/^https?:\/\//, '').slice(0, 70)} <Icon name="ExternalLink" size={14} />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <section aria-label="Steps">
            <h3 className="mb-2 font-semibold">Steps</h3>
            <StepList steps={steps} collections={collections} today={today} onOpenOpp={() => {}} onEdit={onEditStep} empty="No steps yet. Want to add one small thing?" />
            <Button variant="quiet" className="mt-2" onClick={() => onEditStep({ new: true, text: '', date: '', month: '', when: '', opportunityId: opp.id, expected: false, notes: '' })}>
              <Icon name="Plus" size={14} /> Add a step
            </Button>
          </section>
          <div className="flex flex-wrap gap-2">
            {app ? null : (
              <Button
                variant="soft"
                onClick={() => {
                  const { isNew } = startApplying(opp);
                  toast({ message: isNew ? 'Added to your Applications board. One step at a time.' : 'Linked to the card already on your Applications board.' });
                }}
              >
                <Icon name="TrendingUp" size={16} /> Start applying
              </Button>
            )}
            {opp.type === 'school' &&
              (course && !course.deletedAt ? (
                <span className="inline-flex min-h-11 items-center gap-1 text-sm text-muted">
                  <Icon name="Check" size={14} /> In your courses
                </span>
              ) : (
                <Button
                  variant="soft"
                  onClick={() => {
                    const c = s().add('course', { title: opp.title, platform: 'Other', provider: '', link: urls(opp.links)[0] || '', estHours: '', certificate: 'Not started', nextStep: '', tags: [], notes: '', status: 'someday', order: Date.now() });
                    s().update('opportunity', opp.id, { courseId: c.id });
                    toast({ message: 'Added to your courses, resting on the Someday shelf until you start.' });
                  }}
                >
                  <Icon name="GraduationCap" size={16} /> Add to my courses
                </Button>
              ))}
            <Button
              variant="soft"
              onClick={() => {
                s().add('dare', { date: today, text: dareFromIdea(`apply to ${opp.title}`), outcome: 'attempted' });
                toast({ message: 'Logged in Courage & Clarity. Trying is the brave part.' });
              }}
            >
              <Icon name="Flame" size={16} /> Log as a brave thing
            </Button>
            <Button variant="ghost" onClick={() => setEditing(true)}>
              <Icon name="Pencil" size={16} /> Edit
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Reads a plan file on this device and adds it through the store. Nothing leaves the device. */
function ImportPlan({ onClose }) {
  const fileRef = useRef(null);
  const [plan, setPlan] = useState(null);
  const [preview, setPreview] = useState(null);
  const [problem, setProblem] = useState('');
  const idFor = (c, key) => keyedId(s().userId, c, key);

  async function read(file) {
    setProblem('');
    setPreview(null);
    try {
      const data = JSON.parse(await file.text());
      const p = planProblem(data);
      if (p) return setProblem(p);
      setPlan(data);
      setPreview(planImport(s().collections, data, idFor));
    } catch {
      setProblem('I couldn’t read that file. Is it the plan file (it ends in .json)?');
    }
  }

  function apply() {
    const now = nowIso();
    const cols = s().collections;
    const records = [
      ...preview.add.map((x) => makeRecord(x.collection, { ...x.fields, importedAt: now }, { id: x.id, now })),
      ...preview.update.map((x) => patchRecord(cols[x.collection][x.id], { ...x.fields, importedAt: now }, now)),
    ];
    if (records.length) s().commitMany(records);
    toast({ message: records.length ? `Your plan is in: ${preview.newOpps} opportunities and ${preview.newSteps} steps added.` : 'Everything in this file is already here.' });
    onClose();
  }

  return (
    <Modal open onClose={onClose} title="Bring in a plan file" variant="sheet">
      <div className="flex flex-col gap-3 text-sm">
        <p>Pick the plan file you downloaded. It is read here on your device and saved like everything else you write. Anything you have already changed, ticked or removed stays as you left it.</p>
        <input ref={fileRef} type="file" accept=".json,application/json" className="sr-only" aria-label="Plan file" onChange={(e) => e.target.files?.[0] && read(e.target.files[0])} />
        <Button variant="soft" onClick={() => fileRef.current?.click()}>
          <Icon name="FileUp" size={16} /> Choose the file
        </Button>
        {problem && <p role="status">{problem}</p>}
        {preview && plan && (
          <div role="status" className="rounded-2xl bg-surface-2 p-3">
            <p className="font-semibold">{plan.title || 'Your plan'}</p>
            <p>
              {preview.newOpps} new opportunities, {preview.newSteps} new steps
              {preview.watchOuts ? `, ${preview.watchOuts} watch-out${preview.watchOuts === 1 ? '' : 's'}` : ''}.
              {preview.update.length ? ` ${preview.update.length} untouched items get the newer details.` : ''}
              {preview.kept ? ` ${preview.kept} already here, left as they are.` : ''}
            </p>
            <Button className="mt-3" onClick={apply}>
              Add
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}

export default function Opportunities() {
  const { collections, today } = useMind();
  const [params, setParams] = useSearchParams();
  const view = VIEWS.some((v) => v.id === params.get('view')) ? params.get('view') : 'month';
  const setView = (v) => setParams(v === 'month' ? {} : { view: v }, { replace: true });
  const [type, setType] = useState('');
  const [openId, setOpenId] = useState(null);
  const [stepEdit, setStepEdit] = useState(null);
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const month = useMemo(() => thisMonth(collections, today), [collections, today]);
  const plan = useMemo(() => yearPlan(collections), [collections]);
  const ranked = useMemo(() => shortlist(collections), [collections]);
  const all = useMemo(() => opportunitiesBy(collections, type, today), [collections, type, today]);
  const warn = useMemo(() => watchOuts(collections, today), [collections, today]);
  const sum = useMemo(() => planSummary(collections, today), [collections, today]);
  const opps = useMemo(() => opportunitiesBy(collections, '', today), [collections, today]);
  const openOpp = openId && collections.opportunity?.[openId] && !collections.opportunity[openId].deletedAt ? withCard(collections, collections.opportunity[openId]) : null;
  const empty = !sum.opportunities && !plan.length;
  const stepProps = { collections, today, onOpenOpp: setOpenId, onEdit: setStepEdit };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <SectionTitle
          icon="Telescope"
          sub={empty ? 'Programmes, jobs, paper venues and funding you might go for, with the small steps to get there.' : `${sum.opportunities} opportunities · ${sum.applied} applied · this month ${sum.monthDone} of ${sum.monthTotal} steps done`}
          action={
            <div className="flex flex-wrap gap-2">
              <Button variant="soft" onClick={() => setAdding(true)}>
                <Icon name="Plus" size={16} /> Add
              </Button>
              <Button variant="soft" onClick={() => setRefreshing(true)}>
                <Icon name="RotateCcw" size={16} /> Refresh from my sheet
              </Button>
              <Button variant="ghost" onClick={() => setSettingsOpen(true)}>
                <Icon name="Settings" size={16} /> Plan settings
              </Button>
            </div>
          }
        >
          Opportunities
        </SectionTitle>
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
          <DriveLinks />
          {!empty && (
            <Button variant="quiet" onClick={() => downloadForSheet(collections)}>
              <Icon name="Download" size={14} /> Download for my sheet
            </Button>
          )}
          <Button variant="quiet" onClick={() => setImporting(true)}>
            <Icon name="FileUp" size={14} /> Bring in a plan file
          </Button>
        </div>
        <div role="group" aria-label="View" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" aria-pressed={view === v.id} className={chip(view === v.id)} onClick={() => setView(v.id)}>
              {v.label}
            </button>
          ))}
        </div>
      </Card>

      {empty && (
        <Card>
          <p className="text-sm text-muted">Nothing here yet. Want to add one opportunity, or bring in a plan file?</p>
        </Card>
      )}

      <WatchOuts list={warn} onOpenOpp={setOpenId} />

      {!empty && view === 'month' && (
        <>
          <WeekPlanCard />
          <Card>
            <SectionTitle icon="CalendarDays" sub="One small thing at a time is enough.">
              {monthLabel(month.key)}
            </SectionTitle>
            <div className="mb-3">
              <QuietNote monthKey={month.key} />
            </div>
            <StepList steps={month.now} {...stepProps} empty="Nothing planned for this month. Rest is part of the rhythm." />
            <Button variant="quiet" className="mt-2" onClick={() => setStepEdit({ new: true, text: '', date: '', month: today.slice(0, 7), when: '', opportunityId: '', expected: false, notes: '' })}>
              <Icon name="Plus" size={14} /> Add a step this month
            </Button>
          </Card>
          {month.stillOpen.length > 0 && (
            <Fold name="opp-still-open" title="Still open from before" icon="History" summary={`${month.stillOpen.length} to look at when you have room`} defaultOpen={false}>
              <p className="mb-2 text-sm text-muted">No rush. Tick them, move their date, or let them go.</p>
              <StepList steps={month.stillOpen} {...stepProps} empty="" />
            </Fold>
          )}
          <Fold name="opp-coming-up" title={`Coming up in ${monthLabel(month.nextKey)}`} icon="Route" summary={`${month.comingUp.length} steps`}>
            <div className="mb-2">
              <QuietNote monthKey={month.nextKey} />
            </div>
            <StepList steps={month.comingUp} {...stepProps} empty="Nothing planned yet for next month." />
          </Fold>
          <BurnoutCard />
        </>
      )}

      {!empty && view === 'year' &&
        (plan.length ? (
          plan.map((m) => (
            <Fold
              key={m.key || 'none'}
              name={`opp-month-${m.key || 'none'}`}
              title={m.label}
              icon="CalendarDays"
              defaultOpen={m.key >= month.key && m.key <= month.nextKey}
              sub={m.busy ? 'A fuller month. Go gently and let the smaller things wait.' : undefined}
              summary={`${m.done} of ${m.total} done${m.busy ? ' · a fuller month' : ''}`}
            >
              {m.key && (
                <div className="mb-2">
                  <QuietNote monthKey={m.key} />
                </div>
              )}
              <StepList steps={m.steps} {...stepProps} empty="" />
            </Fold>
          ))
        ) : (
          <Card>
            <p className="text-sm text-muted">No steps yet. Want to write one small thing?</p>
          </Card>
        ))}

      {!empty && view === 'shortlist' && (
        <Card>
          <SectionTitle icon="Star" sub="Your ranked few. Use the arrows to change the order; set a rank on any opportunity to add it here.">
            Shortlist
          </SectionTitle>
          {ranked.length ? (
            <ul className="flex flex-col gap-2">
              {ranked.map((o, i) => (
                <OppCard
                  key={o.id}
                  opp={o}
                  collections={collections}
                  today={today}
                  onOpen={setOpenId}
                  rankButtons={
                    <span className="flex">
                      {i > 0 && <IconButton icon="ArrowUp" label={`Move ${o.title} up`} onClick={() => rerank(ranked, o.id, -1).forEach((p) => s().update('opportunity', p.id, { rank: p.rank }))} />}
                      {i < ranked.length - 1 && <IconButton icon="ArrowDown" label={`Move ${o.title} down`} onClick={() => rerank(ranked, o.id, 1).forEach((p) => s().update('opportunity', p.id, { rank: p.rank }))} />}
                    </span>
                  }
                />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nothing on your shortlist yet. Give an opportunity a rank to put it here.</p>
          )}
        </Card>
      )}

      {!empty && view === 'all' && (
        <Card>
          <div role="group" aria-label="Kind" className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
            <button type="button" aria-pressed={!type} className={chip(!type)} onClick={() => setType('')}>
              Everything
            </button>
            {OPP_TYPES.filter((t) => t.value === type || opps.some((o) => (o.type || 'other') === t.value)).map((t) => (
              <button key={t.value} type="button" aria-pressed={type === t.value} className={chip(type === t.value)} onClick={() => setType(t.value)}>
                {t.label}
              </button>
            ))}
          </div>
          {all.length ? (
            <ul className="grid gap-2 md:grid-cols-2">
              {all.map((o) => (
                <OppCard key={o.id} opp={o} collections={collections} today={today} onOpen={setOpenId} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nothing of this kind yet.</p>
          )}
        </Card>
      )}

      {openOpp && !openOpp.deletedAt && <OppDetail opp={openOpp} onClose={() => setOpenId(null)} onEditStep={setStepEdit} />}

      {stepEdit && (
        <Modal open onClose={() => setStepEdit(null)} title={stepEdit.new ? 'Add a step' : 'Edit step'} variant="sheet" wide>
          <RecordForm
            fields={stepFields(opps)}
            initial={{ ...stepEdit, tier: stepEdit.tier ? String(stepEdit.tier) : '', nextAction: stepEdit.nextAction || '', dateBasis: stepEdit.dateBasis || '', category: stepEdit.category || '', date: stepEdit.date || '', month: stepEdit.month || '', when: stepEdit.when || '', notes: stepEdit.notes || '', opportunityId: stepEdit.opportunityId || '' }}
            onCancel={() => setStepEdit(null)}
            onSave={(d) => {
              const { new: isNew, id, collection, createdAt, updatedAt, deletedAt, ...rest } = d;
              if (stepEdit.new) s().add('opportunityStep', { ...cleanStep(rest), order: Date.now() });
              else s().update('opportunityStep', stepEdit.id, cleanStep(rest));
              setStepEdit(null);
            }}
            onRemove={stepEdit.new ? undefined : () => (s().remove('opportunityStep', stepEdit.id, { label: 'Step removed' }), setStepEdit(null))}
          />
        </Modal>
      )}

      {adding && (
        <Modal open onClose={() => setAdding(false)} title="Add an opportunity" variant="sheet" wide>
          <RecordForm
            fields={oppFields}
            initial={{ title: '', type: type || 'school', status: 'Watching', tier: '', rank: '', deadline: '', dateStatus: 'confirmed', deadlineText: '', checkedOn: '', where: '', cost: '', why: '', covered: '', fit: '', paperVersion: '', links: '', notes: '', watchOut: '', watchOutUntil: '' }}
            onCancel={() => setAdding(false)}
            onSave={(d) => {
              const o = s().add('opportunity', cleanOpp(d));
              setAdding(false);
              setOpenId(o.id);
            }}
          />
        </Modal>
      )}

      {importing && <ImportPlan onClose={() => setImporting(false)} />}
      {settingsOpen && <PlanSettings onClose={() => setSettingsOpen(false)} />}
      {refreshing && <SheetRefresh onClose={() => setRefreshing(false)} />}

    </div>
  );
}
