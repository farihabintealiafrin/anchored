import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { decisionFromProgrammes } from '../../store/selectors/courage.js';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { useList } from '../../store/hooks.js';
import {
  COMPASS_STAGES, STAGE_STEPS, PROGRAMME_STATUSES, CRITERIA, DEFAULT_WEIGHTS, weightedScore, programmeTitle, applicationFor, courseStats,
} from '../../store/selectors/mind.js';
import { useMind, useLive, SectionTitle, Out, Countdown, IconButton, EditSheet, chip } from './shared.jsx';

const SECTIONS = [
  ['programmes', 'Programmes'],
  ['compare', 'Compare'],
  ['reflect', 'Here or abroad'],
  ['readiness', 'Readiness'],
  ['research', 'Research'],
  ['documents', 'Documents'],
  ['money', 'Money plan'],
];

const FIELDS = ['Economics', 'Development / Applied Economics', 'Finance', 'Econometrics / Data', 'Public Policy', 'Other'];
const RATING = [{ value: '', label: 'Not rated' }, ...[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} of 5` }))];
const programmeFields = [
  { key: 'university', label: 'University' },
  { key: 'programmeName', label: 'Programme' },
  { key: 'location', label: 'Bangladesh or abroad', type: 'select', options: ['Bangladesh', 'Abroad'] },
  { key: 'status', label: 'Where it stands', type: 'select', options: PROGRAMME_STATUSES, hint: 'Moving it to Applying adds a card to the Applications pipeline.' },
  { key: 'country', label: 'Country' },
  { key: 'city', label: 'City' },
  { key: 'field', label: 'Field', type: 'select', options: ['', ...FIELDS] },
  { key: 'degreeType', label: 'Degree type', type: 'select', options: ['', 'MSc', 'MS', 'MSS', 'MA', 'Other'] },
  { key: 'duration', label: 'Duration' },
  { key: 'mode', label: 'Mode', type: 'select', options: ['', 'Full-time', 'Evening', 'Weekend', 'Online / blended'] },
  { key: 'canWork', label: 'Can I work alongside?', type: 'select', options: ['', 'Yes', 'Partly', 'No', 'Not sure yet'] },
  { key: 'costBdt', label: 'Total cost in BDT (tuition + living)', type: 'number' },
  { key: 'funding', label: 'Scholarships / funding', type: 'textarea', rows: 2 },
  { key: 'reqCgpa', label: 'Entry: CGPA' },
  { key: 'reqTests', label: 'Entry: IELTS / GRE' },
  { key: 'reqMaths', label: 'Entry: maths background' },
  { key: 'reqWork', label: 'Entry: work experience' },
  { key: 'intakes', label: 'Intake months' },
  { key: 'deadline', label: 'Application deadline', type: 'date' },
  { key: 'thesis', label: 'Thesis option', type: 'select', options: ['', 'Yes', 'Optional', 'No', 'Not sure yet'] },
  { key: 'researchAreas', label: 'Research areas / faculty I like', type: 'textarea', rows: 2 },
  { key: 'alumni', label: 'Alumni outcomes', type: 'textarea', rows: 2 },
  { key: 'link', label: 'Official link', type: 'url', placeholder: 'https://' },
  { key: 'verifiedOn', label: 'Details verified on', type: 'date', hint: 'Requirements change every year. Check the official page, then set this date.' },
  { key: 'notes', label: 'Notes', type: 'textarea' },
  ...CRITERIA.map((c) => ({ key: `r_${c.key}`, label: `My rating: ${c.label}`, type: 'select', options: RATING })),
];

/** Moving a programme to Applying makes exactly one pipeline card for it. */
export function ensureApplication(programme) {
  const s = useStore.getState();
  if (programme.status !== 'Applying' || applicationFor(s.collections, programme.id)) return null;
  return s.add('application', {
    name: programmeTitle(programme),
    kind: 'programme',
    stage: 'Preparing documents',
    deadline: programme.deadline || '',
    links: programme.link || '',
    country: programme.country || '',
    funding: programme.funding || '',
    notes: '',
    docs: {},
    programmeId: programme.id,
    order: Date.now(),
  });
}

function StageTracker({ state }) {
  const stage = state.stage || 'Exploring';
  const i = COMPASS_STAGES.indexOf(stage);
  return (
    <Card>
      <SectionTitle icon="Compass" sub="Where you are now. Tap a stage to move.">
        Master's Compass
      </SectionTitle>
      <ol className="-mx-1 flex gap-1 overflow-x-auto pb-1" aria-label="Stages">
        {COMPASS_STAGES.map((st, k) => (
          <li key={st} className="shrink-0">
            <button
              type="button"
              aria-current={st === stage ? 'step' : undefined}
              onClick={() => useStore.getState().setSingleton('compassState', { stage: st })}
              className={`flex min-h-11 items-center gap-1 rounded-full px-3 text-sm ${st === stage ? 'bg-accent font-semibold text-accent-ink' : k < i ? 'bg-surface-2 text-ink' : 'border border-line text-muted'}`}
            >
              {k < i && <Icon name="Check" size={14} />}
              {st}
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-3 flex items-start gap-2 text-sm">
        <Icon name="Sparkles" size={16} className="mt-0.5 text-accent" />
        <span>
          <strong>One gentle next step:</strong> {STAGE_STEPS[stage]}
        </span>
      </p>
    </Card>
  );
}

function Programmes({ state }) {
  const { collections, today } = useMind();
  const all = useLive(collections, 'programme');
  const [where, setWhere] = useState('all');
  const [editing, setEditing] = useState(null);
  const list = all.filter((p) => where === 'all' || p.location === where);
  const weights = state.weights || DEFAULT_WEIGHTS;
  const forEdit = (p) => ({ ...p, ...Object.fromEntries(CRITERIA.map((c) => [`r_${c.key}`, p.ratings?.[c.key] ? String(p.ratings[c.key]) : ''])) });

  return (
    <Card>
      <SectionTitle
        icon="GraduationCap"
        sub="Nothing here is filled in for you. Check each detail on the official page."
        action={
          <Button variant="soft" onClick={() => setEditing({ new: true, location: 'Bangladesh', status: 'Considering', university: '', programmeName: '' })}>
            <Icon name="Plus" size={16} /> Add
          </Button>
        }
      >
        Programme explorer
      </SectionTitle>
      <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Show">
        {[['all', 'All'], ['Bangladesh', 'Bangladesh'], ['Abroad', 'Abroad']].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={where === k} onClick={() => setWhere(k)} className={chip(where === k)}>
            {l}
          </button>
        ))}
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {list.map((p) => {
          const score = weightedScore(p, weights);
          return (
            <li key={p.id} className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs uppercase tracking-widest text-muted">{[p.location, p.city, p.country].filter(Boolean).join(' · ')}</p>
                  <p className="font-heading text-xl">{programmeTitle(p)}</p>
                </div>
                <IconButton icon="Pencil" label={`Edit ${programmeTitle(p)}`} onClick={() => setEditing(forEdit(p))} />
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-surface px-2.5 py-1 font-semibold">{p.status || 'Considering'}</span>
                {p.deadline && <Countdown date={p.deadline} today={today} />}
                {!p.verifiedOn ? (
                  <span className="rounded-full border border-dashed border-line px-2.5 py-1 font-semibold">Verify details</span>
                ) : (
                  <span className="text-muted">Verified on {p.verifiedOn}</span>
                )}
                {score != null && <span className="rounded-full bg-surface px-2.5 py-1">Score {score}</span>}
              </div>
              <p className="text-sm text-muted">
                {[p.mode && `${p.mode}`, p.canWork && `work alongside: ${p.canWork}`, p.costBdt && `৳${Number(p.costBdt).toLocaleString('en-IN')}`].filter(Boolean).join(' · ') || 'Details still to fill in.'}
              </p>
              {p.link && <Out href={p.link} className="text-sm">Official page</Out>}
            </li>
          );
        })}
      </ul>
      {!list.length && <p className="text-sm text-muted">Nothing here yet. Want to add one you are curious about?</p>}
      <EditSheet
        collection="programme"
        editing={editing}
        onClose={() => setEditing(null)}
        fields={programmeFields}
        title={editing?.new ? 'Add a programme' : 'Edit programme'}
        removeLabel="Programme removed"
        onSaved={ensureApplication}
        toRecord={(d) => {
          const ratings = {};
          const rest = {};
          for (const [k, v] of Object.entries(d)) {
            if (k.startsWith('r_')) {
              if (v) ratings[k.slice(2)] = Number(v);
            } else rest[k] = v;
          }
          return { ...rest, ratings };
        }}
      />
    </Card>
  );
}

function Compare({ state }) {
  const { collections, today } = useMind();
  const all = useLive(collections, 'programme');
  const navigate = useNavigate();
  const [picked, setPicked] = useState(() => all.slice(0, 2).map((p) => p.id));
  const weights = { ...DEFAULT_WEIGHTS, ...(state.weights || {}) };
  const chosen = all.filter((p) => picked.includes(p.id));
  const setWeight = (k, v) => useStore.getState().setSingleton('compassState', { weights: { ...weights, [k]: Number(v) } });
  const rows = [
    ['Location', (p) => [p.location, p.city, p.country].filter(Boolean).join(', ')],
    ['Field', (p) => p.field],
    ['Degree', (p) => p.degreeType],
    ['Duration', (p) => p.duration],
    ['Mode', (p) => p.mode],
    ['Can I work alongside?', (p) => p.canWork],
    ['Total cost (BDT)', (p) => (p.costBdt ? `৳${Number(p.costBdt).toLocaleString('en-IN')}` : '')],
    ['Funding', (p) => p.funding],
    ['Entry', (p) => [p.reqCgpa, p.reqTests, p.reqMaths, p.reqWork].filter(Boolean).join(' · ')],
    ['Deadline', (p) => p.deadline],
    ['Thesis', (p) => p.thesis],
    ['Verified on', (p) => p.verifiedOn || 'Verify details'],
  ];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card>
        <SectionTitle icon="Scale" sub="Pick two to four. Rate each programme from its edit sheet, and set how much each thing matters to you.">
          Compare
        </SectionTitle>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Programmes to compare">
          {all.map((p) => {
            const on = picked.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                disabled={!on && picked.length >= 4}
                onClick={() => setPicked((x) => (on ? x.filter((i) => i !== p.id) : [...x, p.id]))}
                className={`${chip(on)} max-w-full py-2 text-left disabled:opacity-50`}
              >
                {programmeTitle(p)}
              </button>
            );
          })}
        </div>
      </Card>
      <Card>
        <SectionTitle icon="Target" sub="0 means it doesn't matter, 5 means it matters most.">
          What matters to me
        </SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          {CRITERIA.map((c) => (
            <label key={c.key} className="flex flex-col gap-1 text-sm font-semibold">
              <span className="flex justify-between">
                {c.label} <span className="tabular-nums text-muted">{weights[c.key]}</span>
              </span>
              <input type="range" min={0} max={5} step={1} value={weights[c.key]} onChange={(e) => setWeight(c.key, e.target.value)} className="min-h-11 accent-[var(--accent)]" />
            </label>
          ))}
        </div>
      </Card>
      {chosen.length >= 2 ? (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-sm">
            <thead>
              <tr>
                <th className="w-40 p-2 text-left text-muted" scope="col">
                  <span className="sr-only">Detail</span>
                </th>
                {chosen.map((p) => (
                  <th key={p.id} scope="col" className="p-2 text-left font-heading text-lg">
                    {programmeTitle(p)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-line">
                <th scope="row" className="p-2 text-left font-semibold">
                  Weighted score
                </th>
                {chosen.map((p) => {
                  const sc = weightedScore(p, weights);
                  return (
                    <td key={p.id} className="p-2">
                      {sc == null ? <span className="text-muted">Rate it first</span> : <strong className="text-lg">{sc} / 100</strong>}
                    </td>
                  );
                })}
              </tr>
              {CRITERIA.map((c) => (
                <tr key={c.key} className="border-t border-line">
                  <th scope="row" className="p-2 text-left font-normal text-muted">
                    {c.label}
                  </th>
                  {chosen.map((p) => (
                    <td key={p.id} className="p-2">
                      {p.ratings?.[c.key] ? `${p.ratings[c.key]} / 5` : '—'}
                    </td>
                  ))}
                </tr>
              ))}
              {rows.map(([label, get]) => (
                <tr key={label} className="border-t border-line">
                  <th scope="row" className="p-2 text-left font-normal text-muted">
                    {label}
                  </th>
                  {chosen.map((p) => (
                    <td key={p.id} className="p-2">
                      {get(p) || '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted">Scores are a thinking aid, not a verdict. Your values and your istikhara come first.</p>
          <Button
            variant="soft"
            className="mt-3"
            onClick={() => {
              const rec = decisionFromProgrammes(collections, chosen, weights, { title: 'Which programme?', today, programmeTitle, criteria: CRITERIA });
              const d = useStore.getState().add('decision', rec);
              navigate(`/courage/decisions/${d.id}`);
            }}
          >
            <Icon name="Scale" size={16} /> Weigh these in the Decision Desk
          </Button>
        </Card>
      ) : (
        <p className="text-sm text-[color:var(--shell-muted)]">Pick at least two programmes to see them side by side.</p>
      )}
    </div>
  );
}

const REFLECT = [
  ['money', 'Money', 'What would each path cost, and what would it free up?'],
  ['family', 'Family', 'Who would I be near, and who would I miss?'],
  ['career', 'Career', 'Which doors does each path open?'],
  ['growth', 'Growth', 'Where would I grow the most, honestly?'],
  ['faith', 'Faith & community', 'Where would my deen feel most supported?'],
  ['timing', 'Timing', 'Is now the right time, or is next year kinder?'],
  ['tenTenTen', '10 / 10 / 10', 'How will I feel about this choice in 10 days, 10 months and 10 years?'],
  ['regret', 'Regret minimisation', 'At 80, which choice would I regret not making?'],
];

function saveReflection(key, value) {
  const s = useStore.getState();
  const current = Object.values(s.collections.compassState || {}).find((x) => !x.deletedAt)?.reflection || {};
  s.setSingleton('compassState', { reflection: { ...current, [key]: value } });
}

function Reflect({ state }) {
  const r = state.reflection || {};
  const close = state.stage === 'Deciding';
  return (
    <Card>
      <SectionTitle icon="Lightbulb" sub="Write slowly. There are no wrong answers here.">
        Stay in Bangladesh, or go abroad?
      </SectionTitle>
      {close && (
        <p className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl bg-surface-2 p-3 text-sm">
          <Icon name="HandHeart" size={18} className="text-accent" />
          You're close to choosing. Pray istikhara, and trust what follows.
          <Link to="/faith/duas?q=istikhara" className="font-semibold underline underline-offset-4">
            The istikhara du'a
          </Link>
        </p>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {REFLECT.map(([key, label, prompt]) => (
          <label key={key} className="flex flex-col gap-1 text-sm font-semibold">
            {label}
            <span className="font-normal text-muted">{prompt}</span>
            <textarea
              rows={3}
              className={`${inputClass} font-normal`}
              defaultValue={r[key] || ''}
              onBlur={(e) => e.target.value !== (r[key] || '') && saveReflection(key, e.target.value)}
            />
          </label>
        ))}
      </div>
      {!close && (
        <p className="mt-3 text-xs text-muted">
          When you reach Deciding, a reminder to pray istikhara will appear here.
        </p>
      )}
    </Card>
  );
}

function Readiness() {
  const { collections } = useMind();
  const items = useLive(collections, 'readinessItem');
  const courses = useLive(collections, 'course');
  const gre = useLive(collections, 'prepApp').find((a) => a.seedKey === 'gre');
  const areas = [...new Set(items.map((i) => i.area))];
  const s = useStore.getState;
  const done = items.filter((i) => i.done).length;
  return (
    <Card>
      <SectionTitle icon="ListChecks" sub={`${done} of ${items.length} ready. Link each item to a course so its progress shows here.`}>
        Readiness for an Economics master's
      </SectionTitle>
      {areas.map((area) => (
        <div key={area} className="mb-4">
          <p className="mb-1 text-sm font-semibold">{area}</p>
          <ul className="flex flex-col gap-2">
            {items
              .filter((i) => i.area === area)
              .map((i) => {
                const course = courses.find((c) => c.id === i.courseId);
                const stats = course ? courseStats(collections, course) : null;
                return (
                  <li key={i.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2">
                    <label className="flex min-h-11 min-w-40 flex-1 items-center gap-2">
                      <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!i.done} onChange={(e) => s().update('readinessItem', i.id, { done: e.target.checked })} />
                      <span className={i.done ? 'line-through decoration-1 opacity-70' : ''}>{i.title}</span>
                    </label>
                    <select aria-label={`Course for ${i.title}`} className={`${inputClass} w-auto min-w-0 max-w-56 text-sm`} value={i.courseId || ''} onChange={(e) => s().update('readinessItem', i.id, { courseId: e.target.value || null })}>
                      <option value="">Link a course…</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title || 'Untitled course'}
                        </option>
                      ))}
                    </select>
                    {stats && <span className="text-xs text-muted">{stats.pct}% · {stats.hours} h</span>}
                    {i.quant && gre && (gre.url ? <Out href={gre.url} className="text-xs">GRE Quant prep</Out> : <Link to="/mind" className="text-xs underline underline-offset-4">GRE Quant prep</Link>)}
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
      <p className="text-xs text-muted">Small and steady is the whole plan.</p>
    </Card>
  );
}

const NOTE_KINDS = [
  { value: 'topic', label: 'Topics that excite me' },
  { value: 'paper', label: 'Papers read' },
  { value: 'thesis', label: 'Thesis ideas' },
  { value: 'professor', label: 'Professors I admire' },
  { value: 'project', label: 'My research paper' },
];

function Research() {
  const { collections } = useMind();
  const notes = useLive(collections, 'researchNote');
  const [editing, setEditing] = useState(null);
  const fields = [
    { key: 'kind', label: 'Kind', type: 'select', options: NOTE_KINDS },
    { key: 'title', label: 'Title' },
    { key: 'link', label: 'Link', type: 'url', placeholder: 'https://' },
    { key: 'text', label: 'Notes', type: 'textarea', rows: 5 },
  ];
  return (
    <Card>
      <SectionTitle icon="Lightbulb" sub="The questions that light you up are part of your application too." action={<Button variant="soft" onClick={() => setEditing({ new: true, kind: 'topic', title: '', link: '', text: '' })}><Icon name="Plus" size={16} /> Add</Button>}>
        Research interests notebook
      </SectionTitle>
      {NOTE_KINDS.map((k) => {
        const list = notes.filter((n) => n.kind === k.value);
        return (
          <div key={k.value} className="mb-4">
            <p className="mb-1 text-sm font-semibold">{k.label}</p>
            {!list.length && <p className="text-sm text-muted">Nothing here yet.</p>}
            <ul className="grid gap-2 md:grid-cols-2">
              {list.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => setEditing(n)} className="flex min-h-11 w-full flex-col items-start rounded-2xl bg-surface-2 p-3 text-left hover:bg-line">
                    <span className="font-semibold">{n.title || 'Untitled'}</span>
                    {n.text && <span className="line-clamp-2 text-sm text-muted">{n.text}</span>}
                    {n.link && <span className="text-xs text-muted">Has a link</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <EditSheet collection="researchNote" editing={editing} onClose={() => setEditing(null)} fields={fields} title={editing?.new ? 'Add a note' : 'Edit note'} removeLabel="Note removed" />
    </Card>
  );
}

const wordCount = (t) => (String(t || '').trim() ? String(t).trim().split(/\s+/).length : 0);

function Documents() {
  const { collections, today } = useMind();
  const docs = useLive(collections, 'document');
  const lors = useLive(collections, 'lorRequest');
  const apps = useLive(collections, 'application');
  const mentors = useLive(collections, 'mentor');
  const [editing, setEditing] = useState(null);
  const [editingLor, setEditingLor] = useState(null);
  const mentorName = (id) => collections.mentor?.[id]?.name || '';
  const mentorId = (name) => mentors.find((m) => m.name === name)?.id || null;
  const appTags = apps.map((a) => a.name || 'Untitled');
  const toIds = (names) => apps.filter((a) => (names || []).includes(a.name || 'Untitled')).map((a) => a.id);
  const toNames = (ids) => apps.filter((a) => (ids || []).includes(a.id)).map((a) => a.name || 'Untitled');
  const docFields = [
    { key: 'type', label: 'Type', type: 'select', options: ['SOP', 'CV', 'Transcript', 'Test score', 'Other'] },
    { key: 'title', label: 'Title' },
    { key: 'version', label: 'Version', type: 'number' },
    { key: 'link', label: 'Link (Drive, Docs…)', type: 'url', placeholder: 'https://' },
    { key: 'text', label: 'Draft text (for SOPs: the word count updates as you write)', type: 'textarea', rows: 8 },
    { key: 'apps', label: 'Linked applications', type: 'tags', options: appTags },
  ];
  const lorFields = [
    { key: 'from', label: 'From (someone in Mentors)', type: 'select', options: ['', ...mentors.filter((m) => m.name).map((m) => m.name)] },
    { key: 'referee', label: 'Referee (if not in Mentors)' },
    { key: 'askedOn', label: 'Asked on', type: 'date' },
    { key: 'reminderOn', label: 'Gentle reminder on', type: 'date' },
    { key: 'received', label: 'Received', type: 'checkbox' },
    { key: 'notes', label: 'Notes', type: 'textarea', rows: 2 },
    { key: 'apps', label: 'For applications', type: 'tags', options: appTags },
  ];
  const groups = ['SOP', 'CV', 'Transcript', 'Test score', 'Other'];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card>
        <SectionTitle icon="FileText" sub="SOP drafts, CV versions, transcripts and scores, each linked to its applications." action={<Button variant="soft" onClick={() => setEditing({ new: true, type: 'SOP', title: '', version: 1, link: '', text: '', apps: [] })}><Icon name="Plus" size={16} /> Add</Button>}>
          Documents hub
        </SectionTitle>
        {!docs.length && <p className="text-sm text-muted">Nothing here yet. Your first SOP draft can be messy.</p>}
        {groups.map((g) => {
          const list = docs.filter((d) => d.type === g).sort((a, b) => (Number(b.version) || 0) - (Number(a.version) || 0));
          if (!list.length) return null;
          return (
            <div key={g} className="mb-3">
              <p className="mb-1 text-sm font-semibold">{g}</p>
              <ul className="flex flex-col gap-2">
                {list.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1">
                      <strong>{d.title || g}</strong> {d.version ? `· v${d.version}` : ''} {d.text ? `· ${wordCount(d.text)} words` : ''}
                      {(d.applicationIds || []).length > 0 && <span className="block text-xs text-muted">For {toNames(d.applicationIds).join(', ')}</span>}
                    </span>
                    {d.link && <Out href={d.link} className="text-xs">Open</Out>}
                    <IconButton icon="Pencil" label={`Edit ${d.title || g}`} onClick={() => setEditing({ ...d, apps: toNames(d.applicationIds) })} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </Card>
      <Card>
        <SectionTitle icon="MailOpen" sub="Who you asked, when, and a gentle reminder date." action={<Button variant="soft" onClick={() => setEditingLor({ new: true, from: '', referee: '', askedOn: today, reminderOn: '', received: false, notes: '', apps: [] })}><Icon name="Plus" size={16} /> Add</Button>}>
          Letters of recommendation
        </SectionTitle>
        {!lors.length && <p className="text-sm text-muted">Nothing here yet.</p>}
        <ul className="flex flex-col gap-2">
          {lors.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2 text-sm">
              <label className="flex min-h-11 items-center gap-2">
                <input type="checkbox" aria-label={`Received from ${mentorName(l.mentorId) || l.referee}`} className="h-5 w-5 accent-[var(--accent)]" checked={!!l.received} onChange={(e) => useStore.getState().update('lorRequest', l.id, { received: e.target.checked })} />
                <strong>{mentorName(l.mentorId) || l.referee || 'Referee'}</strong>
              </label>
              <span className="text-muted">{l.askedOn ? `asked ${l.askedOn}` : ''}</span>
              {!l.received && l.reminderOn && <Countdown date={l.reminderOn} today={today} />}
              {l.received && <span className="text-muted">Received, alhamdulillah</span>}
              <IconButton icon="Pencil" label={`Edit letter from ${mentorName(l.mentorId) || l.referee}`} onClick={() => setEditingLor({ ...l, from: mentorName(l.mentorId), apps: toNames(l.applicationIds) })} className="ml-auto" />
            </li>
          ))}
        </ul>
      </Card>
      <EditSheet collection="document" editing={editing} onClose={() => setEditing(null)} fields={docFields} title={editing?.new ? 'Add a document' : 'Edit document'} removeLabel="Document removed" toRecord={({ apps: a, ...d }) => ({ ...d, version: d.version === '' ? '' : Number(d.version), applicationIds: toIds(a) })} />
      <EditSheet collection="lorRequest" editing={editingLor} onClose={() => setEditingLor(null)} fields={lorFields} title={editingLor?.new ? 'Add a letter' : 'Edit letter'} removeLabel="Letter removed" toRecord={({ apps: a, from, ...d }) => ({ ...d, mentorId: from ? mentorId(from) : null, referee: d.referee || from || '', applicationIds: toIds(a) })} />
    </div>
  );
}

function Money() {
  const { collections } = useMind();
  const programmes = useLive(collections, 'programme');
  const goals = useList('savingsGoal');
  const s = useStore.getState;
  return (
    <Card>
      <SectionTitle icon="PiggyBank" sub="Estimated total cost per option, linked to a savings goal. The full budget room arrives in a later phase.">
        Money plan
      </SectionTitle>
      <ul className="flex flex-col gap-2">
        {programmes.map((p) => {
          const goal = goals.find((g) => g.id === p.savingsGoalId);
          const saved = Number(goal?.saved) || 0;
          const target = Number(goal?.target || p.costBdt) || 0;
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2 text-sm">
              <span className="min-w-40 flex-1">
                <strong>{programmeTitle(p)}</strong>
                <span className="block text-muted">{p.costBdt ? `About ৳${Number(p.costBdt).toLocaleString('en-IN')} in total` : 'Add the total cost from its edit sheet.'}</span>
              </span>
              {goal ? (
                <span className="flex min-w-40 flex-col gap-1">
                  <span className="text-xs text-muted">
                    {goal.name}: ৳{saved.toLocaleString('en-IN')} {target ? `of ৳${target.toLocaleString('en-IN')}` : ''}
                  </span>
                  <span className="h-2 w-full overflow-hidden rounded-full bg-surface" aria-hidden="true">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${target ? Math.min(100, (saved / target) * 100) : 0}%` }} />
                  </span>
                </span>
              ) : (
                <>
                  {goals.length > 0 && (
                    <select aria-label={`Savings goal for ${programmeTitle(p)}`} className={`${inputClass} w-auto text-sm`} value="" onChange={(e) => e.target.value && s().update('programme', p.id, { savingsGoalId: e.target.value })}>
                      <option value="">Link a savings goal…</option>
                      {goals.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <Button
                    variant="soft"
                    onClick={() => {
                      const g = s().add('savingsGoal', { name: `Master's: ${programmeTitle(p)}`, target: p.costBdt ? Number(p.costBdt) : '', saved: 0 });
                      s().update('programme', p.id, { savingsGoalId: g.id });
                    }}
                  >
                    <Icon name="PiggyBank" size={16} /> Start a savings goal
                  </Button>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export default function Compass() {
  const [params, setParams] = useSearchParams();
  const section = params.get('s') || 'programmes';
  const stateRec = useList('compassState')[0] || {};
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <StageTracker state={stateRec} />
      <div className="-mx-1 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Compass sections">
        {SECTIONS.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={section === k} onClick={() => setParams({ s: k }, { replace: true })} className={chip(section === k)}>
            {l}
          </button>
        ))}
      </div>
      {section === 'programmes' && <Programmes state={stateRec} />}
      {section === 'compare' && <Compare state={stateRec} />}
      {section === 'reflect' && <Reflect state={stateRec} />}
      {section === 'readiness' && <Readiness />}
      {section === 'research' && <Research />}
      {section === 'documents' && <Documents />}
      {section === 'money' && <Money />}
    </div>
  );
}
