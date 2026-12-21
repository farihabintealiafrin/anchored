import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DndContext, useDraggable, PointerSensor, TouchSensor, KeyboardSensor, useSensor, useSensors } from '@dnd-kit/core';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import RecordForm from '../../components/ui/RecordForm.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import Droppable from '../today/Droppable.jsx';
import { useStore } from '../../store/index.js';
import { PIPELINE, APP_KINDS, docProgress, lorProgress, checklistFor, linkedDocs, currentIntake, intakeOptions, masterDocs, applicationRows, applicationCountries } from '../../store/selectors/mind.js';
import { MASTER_DOC_GROUPS } from '../../data/seed/mind.js';
import { cardFor } from '../../store/selectors/opportunities.js';
import { APP_OUTCOMES, appOutcome, outcomePatch, rejectionDareFor, rejectionDare, archivedApplications } from '../../store/selectors/applicationOutcome.js';
import Fold from '../../components/ui/Fold.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { inputClass } from '../../components/ui/Field.jsx';
import { useMind, SectionTitle, Countdown, IconButton, chip } from './shared.jsx';
import { format, parseISO } from 'date-fns';

const kindLabel = (k) => APP_KINDS.find((x) => x.value === k)?.label || 'Application';
const NEEDED = ['', 'Yes', 'No', 'Not sure yet'];
const fieldsFor = (intakes) => [
  { key: 'name', label: 'Name (programme, scholarship, school or role)' },
  { key: 'institution', label: 'Institution or funder' },
  { key: 'kind', label: 'Kind', type: 'select', options: APP_KINDS },
  { key: 'stage', label: 'Stage', type: 'select', options: PIPELINE },
  { key: 'intake', label: 'Intake (year you would start)', type: 'select', options: intakes.map((y) => ({ value: y, label: `${y} intake` })) },
  { key: 'country', label: 'Country' },
  { key: 'deadline', label: 'Deadline', type: 'date' },
  { key: 'checkedOn', label: 'Details checked on', type: 'date' },
  { key: 'greRequired', label: 'GRE needed?', type: 'select', options: NEEDED },
  { key: 'ieltsRequired', label: 'IELTS needed?', type: 'select', options: NEEDED },
  { key: 'lorCount', label: 'How many LoRs', type: 'number', step: 1 },
  { key: 'portalUrl', label: 'Application portal', type: 'url', placeholder: 'https://' },
  { key: 'funding', label: 'Funding notes', type: 'textarea', rows: 2 },
  { key: 'links', label: 'Other links (one per line)', type: 'textarea', rows: 2 },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];
const SAVED = ['name', 'institution', 'kind', 'stage', 'intake', 'country', 'deadline', 'checkedOn', 'greRequired', 'ieltsRequired', 'lorCount', 'portalUrl', 'funding', 'links', 'notes'];
const pick = (d) => Object.fromEntries(SAVED.map((k) => [k, d[k] ?? '']));
const BLANK = Object.fromEntries(SAVED.map((k) => [k, '']));

/** A thin bar for how much of a card's checklist is done. */
function Progress({ app, label }) {
  const p = docProgress(app);
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      <span className="h-1.5 min-w-12 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={p.total} aria-valuenow={p.done}>
        <span className="block h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${p.pct}%` }} />
      </span>
      <span className="shrink-0 text-xs text-muted">
        {p.done}/{p.total}
      </span>
    </span>
  );
}

/** Small facts under a name: country, tests, LoRs. */
function Facts({ app }) {
  const { collections } = useMind();
  const lor = lorProgress(collections, app);
  const tests = [app.greRequired === 'Yes' && 'GRE', app.ieltsRequired === 'Yes' && 'IELTS'].filter(Boolean);
  const bits = [app.country, tests.length ? tests.join(' + ') : null, lor.need ? `LoRs ${lor.received}/${lor.need}` : null].filter(Boolean);
  return bits.length ? <span className="text-xs text-muted">{bits.join(' · ')}</span> : null;
}
const titleOf = (a) => a.name || 'Untitled';
const urls = (text) => String(text || '').split(/\s+/).filter((u) => /^https?:\/\//.test(u));

function move(app, dir) {
  const i = PIPELINE.indexOf(app.stage);
  const next = PIPELINE[Math.min(PIPELINE.length - 1, Math.max(0, i + dir))];
  if (next !== app.stage) useStore.getState().update('application', app.id, { stage: next });
}

function AppCard({ app, onOpen }) {
  const { today } = useMind();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: `app:${app.id}` });
  const i = PIPELINE.indexOf(app.stage);
  return (
    <li
      ref={setNodeRef}
      style={transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined}
      className={`rounded-2xl border border-line bg-surface p-3 shadow-sm ${isDragging ? 'z-10 opacity-80 shadow-lg' : ''}`}
    >
      <div className="flex items-start gap-1">
        <button type="button" className="flex min-h-11 min-w-0 flex-1 flex-col items-start text-left" onClick={onOpen}>
          <span className="text-xs uppercase tracking-widest text-muted">{kindLabel(app.kind)}</span>
          <span className="font-semibold">{titleOf(app)}</span>
          {app.institution && <span className="text-sm text-muted">{app.institution}</span>}
          <Facts app={app} />
        </button>
        <button type="button" {...listeners} {...attributes} aria-label={`Drag ${app.name}`} className="flex min-h-11 min-w-11 cursor-grab touch-none items-center justify-center rounded-full text-muted hover:bg-surface-2">
          <Icon name="GripVertical" size={16} />
        </button>
      </div>
      <div className="mt-1 flex items-center gap-2">
        <Progress app={app} label={`${titleOf(app)}: checklist done`} />
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <Countdown date={app.deadline} today={today} />
        <span className="ml-auto flex">
          {i > 0 && <IconButton icon="ChevronLeft" label={`Move ${app.name} back to ${PIPELINE[i - 1]}`} onClick={() => move(app, -1)} />}
          {i < PIPELINE.length - 1 && <IconButton icon="ChevronRight" label={`Move ${app.name} on to ${PIPELINE[i + 1]}`} onClick={() => move(app, 1)} />}
        </span>
      </div>
    </li>
  );
}

/** How it ended (in its one home), the Dare & Do bridge for a no, and the Completed drawer. */
function OutcomeAndArchive({ app, onClose }) {
  const { collections, today } = useMind();
  const s = useStore.getState;
  const outcome = appOutcome(collections, app);
  const dare = rejectionDareFor(collections, app);
  const setOutcome = (value) => {
    const { collection, id, patch } = outcomePatch(collections, app, value);
    s().update(collection, id, patch);
  };
  const late = ['Submitted', 'Interview', 'Result'].includes(app.stage) || outcome;
  return (
    <div className="mb-4 flex flex-col gap-2 rounded-2xl border border-line p-3">
      {late && (
        <div role="radiogroup" aria-label="How it ended" className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">How it ended</span>
          {['', ...APP_OUTCOMES].map((o) => (
            <button key={o || 'waiting'} type="button" role="radio" aria-checked={outcome === o} onClick={() => setOutcome(o)} className={chip(outcome === o)}>
              {o || 'Still waiting'}
            </button>
          ))}
        </div>
      )}
      {outcome === 'Not this time' && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {dare ? (
            <Link to="/courage" className="inline-flex min-h-11 items-center gap-1 underline underline-offset-4">
              <Icon name="Award" size={16} className="text-accent" /> Logged in Dare &amp; Do. Every no is proof you asked.
            </Link>
          ) : (
            <Button
              variant="soft"
              onClick={() => {
                s().add('dare', rejectionDare(app, today));
                toast({ message: 'Logged in your 1000 Rejections Diary. +10 XP and a Badge of Courage.' });
              }}
            >
              <Icon name="Award" size={16} /> Log in Dare &amp; Do
            </Button>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {app.archived ? (
          <>
            <span className="text-muted">In the Completed drawer.</span>
            <Button variant="quiet" onClick={() => s().update('application', app.id, { archived: false })}>
              <Icon name="ArchiveRestore" size={16} /> Bring it back to the board
            </Button>
          </>
        ) : (
          <Button
            variant="quiet"
            onClick={() => {
              s().update('application', app.id, { archived: true });
              toast({ message: 'Moved to Completed. Nothing was deleted.' });
              onClose();
            }}
          >
            <Icon name="Archive" size={16} /> Move to Completed
          </Button>
        )}
      </div>
    </div>
  );
}

/** Finished rounds and cards she has put away: folded at the bottom, history kept. */
function CompletedDrawer({ onOpen }) {
  const { collections } = useMind();
  const list = archivedApplications(collections);
  if (!list.length) return null;
  return (
    <Fold name="applications-completed" title="Completed" icon="Archive" defaultOpen={false} summary={`${list.length} put away, nothing deleted`}>
      <ul className="flex flex-col gap-2">
        {list.map((a) => {
          const o = appOutcome(collections, a);
          return (
            <li key={a.id}>
              <button type="button" onClick={() => onOpen(a.id)} className="flex min-h-11 w-full flex-wrap items-center gap-2 rounded-2xl bg-surface-2 p-3 text-left hover:bg-line">
                <span className="font-semibold">{a.name || 'Application'}</span>
                <span className="text-sm text-muted">
                  {a.intake ? `${a.intake} intake · ` : ''}
                  {o || a.stage || 'Researching'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Fold>
  );
}

function AppDetail({ app, onClose }) {
  const { collections, today } = useMind();
  const fields = fieldsFor(intakeOptions(collections, today));
  const linked = useMemo(() => linkedDocs(collections, app.id), [collections, app.id]);
  const s = useStore.getState;
  const docs = app.docs || {};
  const fromPlan = useMemo(() => Object.values(collections.opportunity || {}).find((o) => !o.deletedAt && cardFor(collections, o)?.id === app.id), [collections, app.id]);
  return (
    <Modal open onClose={onClose} title={app.name || 'Application'} variant="sheet" wide>
      {fromPlan && (
        <p className="mb-3 text-sm text-muted">
          From your plan:{' '}
          <Link to="/mind/opportunities?view=all" className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4">
            {fromPlan.title}
          </Link>
          . Its steps and tier stay there; this card holds the stage, deadline and checklist.
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Countdown date={app.deadline} today={today} />
        <span className="text-sm text-muted">{app.stage}</span>
        {app.intake && <span className="text-sm text-muted">· {app.intake} intake</span>}
        {app.institution && <span className="text-sm text-muted">· {app.institution}</span>}
      </div>
      {app.portalUrl && /^https?:\/\//.test(app.portalUrl) && (
        <a href={app.portalUrl} target="_blank" rel="noopener noreferrer" className="mb-3 inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4">
          Open the application portal <Icon name="ExternalLink" size={14} />
        </a>
      )}
      {app.funding && <p className="mb-3 whitespace-pre-wrap text-sm"><span className="font-semibold">Funding: </span>{app.funding}</p>}
      {app.notes && <p className="mb-3 whitespace-pre-wrap rounded-2xl bg-surface-2 p-3 text-sm">{app.notes}</p>}
      {app.checkedOn && (
        <p className="mb-4 text-xs text-muted">
          Details checked on {format(parseISO(app.checkedOn), 'd MMMM yyyy')}. Calls change every year, so verify on the official page before relying on a date.
        </p>
      )}
      <OutcomeAndArchive app={app} onClose={onClose} />
      <fieldset className="mb-4">
        <legend className="mb-1 text-sm font-semibold">Checklist</legend>
        <div className="mb-2 flex max-w-sm items-center">
          <Progress app={app} label="Checklist done" />
        </div>
        <div className="flex flex-wrap gap-2">
          {checklistFor(app).map((d) => (
            <label key={d} className="flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-3 text-sm">
              <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!docs[d]} onChange={(e) => s().update('application', app.id, { docs: { ...docs, [d]: e.target.checked } })} />
              {d}
            </label>
          ))}
        </div>
      </fieldset>
      {(linked.documents.length > 0 || linked.lors.length > 0) && (
        <div className="mb-4 text-sm">
          <p className="font-semibold">Linked from the Documents hub</p>
          <ul className="mt-1 flex flex-wrap gap-2">
            {linked.documents.map((d) => (
              <li key={d.id} className="rounded-full bg-surface-2 px-3 py-1">
                {d.type}: {d.title || 'Untitled'}
                {d.version ? ` (v${d.version})` : ''}
              </li>
            ))}
            {linked.lors.map((l) => (
              <li key={l.id} className="rounded-full bg-surface-2 px-3 py-1">
                LOR: {l.referee || 'Referee'} {l.received ? '· received' : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
      {urls(app.links).length > 0 && (
        <ul className="mb-4 flex flex-col gap-1 text-sm">
          {urls(app.links).map((u) => (
            <li key={u}>
              <a href={u} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 break-all underline underline-offset-4">
                {u.replace(/^https?:\/\//, '')} <Icon name="ExternalLink" size={14} />
              </a>
            </li>
          ))}
        </ul>
      )}
      <RecordForm
        fields={fields}
        initial={{ ...BLANK, ...app, intake: app.intake || currentIntake(today), lorCount: app.lorCount ?? '' }}
        onSave={(d) => {
          s().update('application', app.id, pick(d));
          onClose();
        }}
        onCancel={onClose}
        onRemove={() => (s().remove('application', app.id, { label: 'Application removed' }), onClose())}
      />
    </Modal>
  );
}

/** One master list of the documents applications ask for, to gather once and tick as a whole. */
function MasterDocs() {
  const { collections } = useMind();
  const { docs, done, total } = useMemo(() => masterDocs(collections), [collections]);
  const [name, setName] = useState('');
  const [group, setGroup] = useState(MASTER_DOC_GROUPS[0]);
  const s = useStore.getState;
  const groups = [...MASTER_DOC_GROUPS, ...new Set(docs.map((d) => d.group).filter((g) => !MASTER_DOC_GROUPS.includes(g)))];
  return (
    <Card>
      <SectionTitle icon="ClipboardList" sub="Everything most applications ask for, in one place. Gather each once and tick it off for all of them.">
        Documents I'll need
      </SectionTitle>
      {total > 0 && (
        <div className="mb-3">
          <p className="mb-1 text-sm">
            <strong>{done}</strong> of {total} ready
          </p>
          <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label="Documents ready" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
            <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
          </div>
        </div>
      )}
      {!total && <p className="text-sm text-muted">Nothing here yet. Want to add the first document?</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {groups.map((g) => {
          const list = docs.filter((d) => (d.group || 'Other') === g);
          if (!list.length) return null;
          return (
            <section key={g} aria-label={g} className="rounded-2xl bg-surface-2 p-3">
              <h3 className="text-sm font-semibold">{g}</h3>
              <ul className="flex flex-col">
                {list.map((d) => (
                  <li key={d.id} className="flex items-start gap-2">
                    <label className="flex min-h-11 flex-1 items-start gap-2 py-2 text-sm">
                      <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]" checked={!!d.done} onChange={(e) => s().update('masterDoc', d.id, { done: e.target.checked })} />
                      <span>
                        <span className={d.done ? 'line-through opacity-70' : ''}>{d.name}</span>
                        {d.hint && <span className="block text-xs text-muted">{d.hint}</span>}
                        {d.openIn > 0 && !d.done && (
                          <span className="block text-xs text-muted">
                            Still unticked on {d.openIn} application {d.openIn === 1 ? 'card' : 'cards'}
                          </span>
                        )}
                      </span>
                    </label>
                    <IconButton icon="X" label={`Remove ${d.name}`} onClick={() => s().remove('masterDoc', d.id, { label: 'Document removed' })} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <form
        className="mt-3 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          s().add('masterDoc', { name: name.trim(), group, hint: '', done: false, notes: '', order: Date.now() });
          setName('');
        }}
      >
        <label htmlFor="mdoc-add" className="sr-only">
          Another document
        </label>
        <input id="mdoc-add" className={`${inputClass} min-w-0 flex-1`} placeholder="Another document" value={name} onChange={(e) => setName(e.target.value)} />
        <label htmlFor="mdoc-group" className="sr-only">
          Group
        </label>
        <select id="mdoc-group" className={`${inputClass} !w-auto`} value={group} onChange={(e) => setGroup(e.target.value)}>
          {MASTER_DOC_GROUPS.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <Button type="submit" variant="soft">
          Add
        </Button>
      </form>
    </Card>
  );
}

// Board or table, and the chosen intake, are remembered on this device only (never synced).
const VIEW_KEY = 'anchored.applications';
function readView() {
  try {
    return JSON.parse(localStorage.getItem(VIEW_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
function saveView(patch) {
  try {
    localStorage.setItem(VIEW_KEY, JSON.stringify({ ...readView(), ...patch }));
  } catch {
    /* private mode: just don't remember */
  }
}

/** Every card in one list, nearest deadline first. A table on wide screens, stacked rows on a phone. */
function AppTable({ rows, onOpen }) {
  const { today } = useMind();
  if (!rows.length) return <p className="py-3 text-sm text-muted">Nothing matches yet. Want to add one, or loosen a filter?</p>;
  return (
    <>
      <ul className="flex flex-col gap-2 md:hidden">
        {rows.map((a) => (
          <li key={a.id}>
            <button type="button" onClick={() => onOpen(a.id)} className="flex w-full flex-col gap-1 rounded-2xl bg-surface-2 p-3 text-left">
              <span className="flex w-full items-start gap-2">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{titleOf(a)}</span>
                  {a.institution && <span className="block text-sm text-muted">{a.institution}</span>}
                </span>
                <Countdown date={a.deadline} today={today} />
              </span>
              <span className="text-xs text-muted">
                {kindLabel(a.kind)} · {PIPELINE.includes(a.stage) ? a.stage : 'Researching'}
              </span>
              <Facts app={a} />
              <span className="flex w-full">
                <Progress app={a} label={`${titleOf(a)}: checklist done`} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-widest text-muted">
            <tr className="border-b border-line">
              <th className="py-2 pr-3 font-semibold">Name</th>
              <th className="py-2 pr-3 font-semibold">Kind</th>
              <th className="py-2 pr-3 font-semibold">Country</th>
              <th className="py-2 pr-3 font-semibold">Deadline</th>
              <th className="py-2 pr-3 font-semibold">Stage</th>
              <th className="py-2 pr-3 font-semibold">Needs</th>
              <th className="w-40 py-2 font-semibold">Checklist</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="border-b border-line align-top last:border-0">
                <td className="py-2 pr-3">
                  <button type="button" onClick={() => onOpen(a.id)} className="min-h-11 text-left font-semibold underline-offset-4 hover:underline">
                    {titleOf(a)}
                    {a.institution && <span className="block text-xs font-normal text-muted">{a.institution}</span>}
                  </button>
                </td>
                <td className="py-2 pr-3">{kindLabel(a.kind)}</td>
                <td className="py-2 pr-3">{a.country || <span className="text-muted">-</span>}</td>
                <td className="py-2 pr-3">
                  <Countdown date={a.deadline} today={today} />
                  {a.deadline && <span className="block pt-1 text-xs text-muted">{format(parseISO(a.deadline), 'd MMM yyyy')}</span>}
                </td>
                <td className="py-2 pr-3">{PIPELINE.includes(a.stage) ? a.stage : 'Researching'}</td>
                <td className="py-2 pr-3 text-xs">
                  <NeedsCell app={a} />
                </td>
                <td className="py-2">
                  <span className="flex">
                    <Progress app={a} label={`${titleOf(a)}: checklist done`} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function NeedsCell({ app }) {
  const { collections } = useMind();
  const lor = lorProgress(collections, app);
  const bits = [app.greRequired === 'Yes' && 'GRE', app.ieltsRequired === 'Yes' && 'IELTS', lor.need && `${lor.need} LoRs (${lor.received} in)`].filter(Boolean);
  return bits.length ? bits.join(' · ') : <span className="text-muted">-</span>;
}

export default function Pipeline() {
  const { collections, today } = useMind();
  const intakes = useMemo(() => intakeOptions(collections, today), [collections, today]);
  const thisIntake = currentIntake(today);
  const remembered = useMemo(readView, []);
  const [intake, setIntakeState] = useState(remembered.intake ?? thisIntake);
  const [view, setViewState] = useState(remembered.view === 'table' ? 'table' : 'board');
  const [kind, setKind] = useState('');
  const [stageF, setStageF] = useState('');
  const [country, setCountry] = useState('');
  const setIntake = (v) => (setIntakeState(v), saveView({ intake: v }));
  const setView = (v) => (setViewState(v), saveView({ view: v }));
  const countries = useMemo(() => applicationCountries(collections), [collections]);
  const rows = useMemo(() => applicationRows(collections, { intake, kind, stage: view === 'table' ? stageF : '', country }, today), [collections, intake, kind, stageF, country, view, today]);
  const cols = useMemo(() => {
    const out = Object.fromEntries(PIPELINE.map((st) => [st, []]));
    for (const a of rows) (out[a.stage] || out.Researching).push(a);
    return out;
  }, [rows]);
  const fields = fieldsFor(intakes);
  const [params, setParams] = useSearchParams();
  const [open, setOpenState] = useState(() => params.get('card'));
  const setOpen = (id) => {
    setOpenState(id);
    if (!id && params.get('card')) setParams({}, { replace: true });
  };
  const [adding, setAdding] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor)
  );
  const openApp = open && collections.application?.[open] && !collections.application[open].deletedAt ? collections.application[open] : null;
  const filtered = kind || country || (view === 'table' && stageF);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <SectionTitle
          icon="TrendingUp"
          sub={view === 'board' ? "Drag a card, or use its arrows. Nearest deadline first. Deadlines within 14 days also show in Today's Do First." : 'Every application in one list, nearest deadline first. Tap a name to open it.'}
          action={
            <Button variant="soft" onClick={() => setAdding(true)}>
              <Icon name="Plus" size={16} /> Add
            </Button>
          }
        >
          Applications
        </SectionTitle>
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <label htmlFor="intake" className="flex min-w-40 flex-col gap-1 text-sm font-semibold">
            Intake
            <select id="intake" className={inputClass} value={intake} onChange={(e) => setIntake(e.target.value)}>
              {intakes.map((y) => (
                <option key={y} value={y}>
                  {y} intake{y === thisIntake ? ' (this round)' : Number(y) === Number(thisIntake) + 1 ? ' (next year)' : ''}
                </option>
              ))}
              <option value="">All intakes</option>
            </select>
          </label>
          {countries.length > 0 && (
            <label htmlFor="app-country" className="flex min-w-36 flex-col gap-1 text-sm font-semibold">
              Country
              <select id="app-country" className={inputClass} value={country} onChange={(e) => setCountry(e.target.value)}>
                <option value="">Any country</option>
                {countries.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          )}
          {view === 'table' && (
            <label htmlFor="app-stage" className="flex min-w-40 flex-col gap-1 text-sm font-semibold">
              Stage
              <select id="app-stage" className={inputClass} value={stageF} onChange={(e) => setStageF(e.target.value)}>
                <option value="">Every stage</option>
                {PIPELINE.map((st) => (
                  <option key={st}>{st}</option>
                ))}
              </select>
            </label>
          )}
          <div className="ml-auto flex gap-1 rounded-full bg-surface-2 p-1" role="group" aria-label="View">
            {[['board', 'Board', 'Columns3'], ['table', 'Table', 'Table2']].map(([k, l, ic]) => (
              <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)} className={`flex min-h-11 items-center gap-1 rounded-full px-4 text-sm transition ${view === k ? 'bg-accent text-accent-ink' : 'text-ink hover:bg-line'}`}>
                <Icon name={ic} size={16} /> {l}
              </button>
            ))}
          </div>
        </div>
        <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto px-1 pb-1" role="group" aria-label="Kind">
          {[['', 'All kinds'], ...APP_KINDS.map((k) => [k.value, k.label])].map(([k, l]) => (
            <button key={k || 'all'} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={chip(kind === k)}>
              {l}
            </button>
          ))}
        </div>
        {filtered && (
          <p className="mb-2 text-xs text-muted">
            Showing {rows.length} with filters on.{' '}
            <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => (setKind(''), setCountry(''), setStageF(''))}>
              Clear filters
            </button>
          </p>
        )}
        {view === 'table' ? (
          <AppTable rows={rows} onOpen={setOpen} />
        ) : (
        <DndContext
          sensors={sensors}
          onDragEnd={({ active, over }) => {
            if (!over) return;
            const id = String(active.id).slice(4);
            const stage = String(over.id).slice(6);
            if (PIPELINE.includes(stage)) useStore.getState().update('application', id, { stage });
          }}
        >
          <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
            {PIPELINE.map((stage) => (
              <Droppable key={stage} id={`stage:${stage}`} className="flex w-64 shrink-0 snap-start flex-col rounded-2xl bg-surface-2 p-2" aria-label={stage}>
                <p className="px-2 py-1 text-sm font-semibold">
                  {stage} <span className="text-muted">· {cols[stage].length}</span>
                </p>
                <ul className="flex min-h-20 flex-col gap-2">
                  {cols[stage].map((a) => (
                    <AppCard key={a.id} app={a} onOpen={() => setOpen(a.id)} />
                  ))}
                </ul>
                {!cols[stage].length && <p className="px-2 py-3 text-xs text-muted">Nothing here yet.</p>}
              </Droppable>
            ))}
          </div>
        </DndContext>
        )}
      </Card>
      <CompletedDrawer onOpen={setOpen} />
      <MasterDocs />
      {openApp && <AppDetail app={openApp} onClose={() => setOpen(null)} />}
      {adding && (
        <Modal open onClose={() => setAdding(false)} title="Add an application" variant="sheet" wide>
          <RecordForm
            fields={fields}
            initial={{ ...BLANK, kind: 'programme', stage: 'Researching', intake: intake || thisIntake }}
            onCancel={() => setAdding(false)}
            onSave={(d) => {
              useStore.getState().add('application', { ...pick(d), docs: {}, order: Date.now() });
              setAdding(false);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
