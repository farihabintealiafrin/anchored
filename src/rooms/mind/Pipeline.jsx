import { useMemo, useState } from 'react';
import { DndContext, useDraggable, PointerSensor, TouchSensor, KeyboardSensor, useSensor, useSensors } from '@dnd-kit/core';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import RecordForm from '../../components/ui/RecordForm.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import Droppable from '../today/Droppable.jsx';
import { useStore } from '../../store/index.js';
import { PIPELINE, APP_KINDS, DOC_CHECKLIST, pipelineColumns, docProgress, linkedDocs, currentIntake, intakeOptions, masterDocs } from '../../store/selectors/mind.js';
import { MASTER_DOC_GROUPS } from '../../data/seed/mind.js';
import { inputClass } from '../../components/ui/Field.jsx';
import { useMind, SectionTitle, Countdown, IconButton } from './shared.jsx';
import { format, parseISO } from 'date-fns';

const kindLabel = (k) => APP_KINDS.find((x) => x.value === k)?.label || 'Application';
const fieldsFor = (intakes) => [
  { key: 'name', label: 'Name (programme, scholarship or job)' },
  { key: 'kind', label: 'Kind', type: 'select', options: APP_KINDS },
  { key: 'stage', label: 'Stage', type: 'select', options: PIPELINE },
  { key: 'intake', label: 'Intake (year you would start)', type: 'select', options: intakes.map((y) => ({ value: y, label: `${y} intake` })) },
  { key: 'deadline', label: 'Deadline', type: 'date' },
  { key: 'checkedOn', label: 'Details checked on', type: 'date' },
  { key: 'links', label: 'Links (one per line)', type: 'textarea', rows: 2 },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];
const urls = (text) => String(text || '').split(/\s+/).filter((u) => /^https?:\/\//.test(u));

function move(app, dir) {
  const i = PIPELINE.indexOf(app.stage);
  const next = PIPELINE[Math.min(PIPELINE.length - 1, Math.max(0, i + dir))];
  if (next !== app.stage) useStore.getState().update('application', app.id, { stage: next });
}

function AppCard({ app, onOpen }) {
  const { today } = useMind();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: `app:${app.id}` });
  const docs = docProgress(app);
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
          <span className="font-semibold">{app.name || 'Untitled'}</span>
        </button>
        <button type="button" {...listeners} {...attributes} aria-label={`Drag ${app.name}`} className="flex min-h-11 min-w-11 cursor-grab touch-none items-center justify-center rounded-full text-muted hover:bg-surface-2">
          <Icon name="GripVertical" size={16} />
        </button>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <Countdown date={app.deadline} today={today} />
        <span className="text-xs text-muted">
          Docs {docs.done}/{docs.total}
        </span>
        <span className="ml-auto flex">
          {i > 0 && <IconButton icon="ChevronLeft" label={`Move ${app.name} back to ${PIPELINE[i - 1]}`} onClick={() => move(app, -1)} />}
          {i < PIPELINE.length - 1 && <IconButton icon="ChevronRight" label={`Move ${app.name} on to ${PIPELINE[i + 1]}`} onClick={() => move(app, 1)} />}
        </span>
      </div>
    </li>
  );
}

function AppDetail({ app, onClose }) {
  const { collections, today } = useMind();
  const fields = fieldsFor(intakeOptions(collections, today));
  const linked = useMemo(() => linkedDocs(collections, app.id), [collections, app.id]);
  const s = useStore.getState;
  const docs = app.docs || {};
  return (
    <Modal open onClose={onClose} title={app.name || 'Application'} variant="sheet" wide>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Countdown date={app.deadline} today={today} />
        <span className="text-sm text-muted">{app.stage}</span>
        {app.intake && <span className="text-sm text-muted">· {app.intake} intake</span>}
      </div>
      {app.notes && <p className="mb-3 whitespace-pre-wrap rounded-2xl bg-surface-2 p-3 text-sm">{app.notes}</p>}
      {app.checkedOn && (
        <p className="mb-4 text-xs text-muted">
          Details checked on {format(parseISO(app.checkedOn), 'd MMMM yyyy')}. Calls change every year, so verify on the official page before relying on a date.
        </p>
      )}
      <fieldset className="mb-4">
        <legend className="mb-1 text-sm font-semibold">Document checklist</legend>
        <div className="flex flex-wrap gap-2">
          {DOC_CHECKLIST.map((d) => (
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
        initial={{ ...app, intake: app.intake || currentIntake(today), checkedOn: app.checkedOn || '' }}
        onSave={(d) => {
          s().update('application', app.id, { name: d.name, kind: d.kind, stage: d.stage, intake: d.intake, deadline: d.deadline, checkedOn: d.checkedOn, links: d.links, notes: d.notes });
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

export default function Pipeline() {
  const { collections, today } = useMind();
  const intakes = useMemo(() => intakeOptions(collections, today), [collections, today]);
  const thisIntake = currentIntake(today);
  const [intake, setIntake] = useState(thisIntake);
  const cols = useMemo(() => pipelineColumns(collections, intake, today), [collections, intake, today]);
  const fields = fieldsFor(intakes);
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor)
  );
  const openApp = open && collections.application?.[open];

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <SectionTitle
          icon="TrendingUp"
          sub="Drag a card, or use its arrows. Deadlines within 14 days also show in Today's Do First."
          action={
            <Button variant="soft" onClick={() => setAdding(true)}>
              <Icon name="Plus" size={16} /> Add
            </Button>
          }
        >
          Applications pipeline
        </SectionTitle>
        <label htmlFor="intake" className="mb-3 flex max-w-xs flex-col gap-1 text-sm font-semibold">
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
      </Card>
      <MasterDocs />
      {openApp && <AppDetail app={openApp} onClose={() => setOpen(null)} />}
      {adding && (
        <Modal open onClose={() => setAdding(false)} title="Add an application" variant="sheet" wide>
          <RecordForm
            fields={fields}
            initial={{ name: '', kind: 'programme', stage: 'Researching', intake: intake || thisIntake, deadline: '', checkedOn: '', links: '', notes: '' }}
            onCancel={() => setAdding(false)}
            onSave={(d) => {
              useStore.getState().add('application', { ...d, docs: {}, order: Date.now() });
              setAdding(false);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
