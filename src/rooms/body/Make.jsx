import { FoldHeading } from '../../components/ui/Fold.jsx';
import { useMemo, useState } from 'react';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import TagFilter from '../../components/ui/TagFilter.jsx';
import { useStore } from '../../store/index.js';
import { toast } from '../../components/ui/toastStore.js';
import { newId } from '../../lib/ids.js';
import { MAKE_STATUSES } from '../../data/seed/home.js';
import { makeBoard, materialsProgress } from '../../store/selectors/home.js';
import { allTags, filterByTags } from '../../store/selectors/tags.js';
import { useMind, useLive, SectionTitle, Out, IconButton, EditSheet } from '../mind/shared.jsx';
import { dayKey } from '../../lib/dates.js';

const s = () => useStore.getState();
const STATUS_ICON = { Idea: 'Lightbulb', 'Gathering materials': 'ShoppingBasket', Making: 'Hammer', Done: 'Gift' };
const projectFields = (tags) => [
  { key: 'title', label: 'What you want to make', wide: true },
  { key: 'status', label: 'Stage', type: 'select', options: MAKE_STATUSES },
  { key: 'forWhom', label: 'For (optional)', placeholder: 'e.g. myself, a friend' },
  { key: 'tags', label: 'Tags', type: 'tagInput', suggestions: tags, hint: 'e.g. DIY, Gift, Sewing, Faith' },
  { key: 'link', label: 'A tutorial or idea link', type: 'url', placeholder: 'https://', wide: true },
  { key: 'steps', label: 'How to make it', type: 'textarea', rows: 4 },
  { key: 'notes', label: 'Notes', type: 'textarea', rows: 3 },
  { key: 'images', label: 'Pictures (inspiration or the finished piece)', type: 'images' },
];

function Materials({ project }) {
  const [text, setText] = useState('');
  const list = project.materials || [];
  const save = (materials) => s().update('makeProject', project.id, { materials });
  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm font-semibold">Materials</p>
      {!list.length && <p className="text-sm text-muted">Nothing listed yet.</p>}
      <ul className="flex flex-col">
        {list.map((m) => (
          <li key={m.id} className="flex items-center gap-1">
            <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-sm">
              <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--accent)]" checked={!!m.have} onChange={(e) => save(list.map((x) => (x.id === m.id ? { ...x, have: e.target.checked } : x)))} />
              <span className={m.have ? 'opacity-70' : ''}>{m.text}</span>
              {m.have && <span className="text-xs text-muted">(have it)</span>}
            </label>
            <IconButton icon="X" label={`Remove ${m.text}`} onClick={() => save(list.filter((x) => x.id !== m.id))} className="text-muted" />
          </li>
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) save([...list, { id: newId(), text: text.trim(), have: false }]);
          setText('');
        }}
      >
        <label htmlFor={`mat-${project.id}`} className="sr-only">
          Add a material
        </label>
        <input id={`mat-${project.id}`} className={`${inputClass} min-w-0 flex-1 text-sm`} placeholder="Add a material" value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" variant="soft" disabled={!text.trim()}>
          Add
        </Button>
      </form>
    </div>
  );
}

function ProjectCard({ project, tags }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const m = materialsProgress(project);
  const i = MAKE_STATUSES.indexOf(project.status);
  const next = MAKE_STATUSES[i + 1];
  return (
    <li className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-3">
      <div className="flex items-start gap-2">
        <button type="button" className="min-h-11 min-w-0 flex-1 text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="block font-heading text-lg leading-tight">{project.title || 'Something to make'}</span>
          <span className="block text-xs text-muted">
            {[project.forWhom && `For ${project.forWhom}`, m.total ? `${m.have} of ${m.total} materials` : ''].filter(Boolean).join(' · ') || 'Tap to open'}
          </span>
        </button>
        <IconButton icon="Pencil" label={`Edit ${project.title}`} onClick={() => setEditing({ ...project, tags: project.tags || [], images: project.images || [] })} />
      </div>
      {(project.tags || []).length > 0 && (
        <ul className="flex flex-wrap gap-1" aria-label="Tags">
          {project.tags.map((t) => (
            <li key={t} className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">
              {t}
            </li>
          ))}
        </ul>
      )}
      {open && (
        <div className="flex flex-col gap-3 border-t border-line pt-2">
          <Materials project={project} />
          {project.steps && (
            <div>
              <p className="text-sm font-semibold">How to Make It</p>
              <p className="whitespace-pre-wrap text-sm">{project.steps}</p>
            </div>
          )}
          {project.notes && (
            <div>
              <p className="text-sm font-semibold">Notes</p>
              <p className="whitespace-pre-wrap text-sm">{project.notes}</p>
            </div>
          )}
          {(project.images || []).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {project.images.map((img) => (
                <img key={img.id} src={img.data} alt={img.caption || project.title} className="h-24 w-24 rounded-xl object-cover" />
              ))}
            </div>
          )}
          {project.link && <Out href={project.link} className="text-sm">Open the link</Out>}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {next && (
          <Button
            variant="soft"
            onClick={() => {
              s().update('makeProject', project.id, { status: next, ...(next === 'Done' ? { doneOn: dayKey() } : {}) });
              if (next === 'Done') toast({ message: 'Made by your own hands. Lovely.' });
            }}
          >
            <Icon name={STATUS_ICON[next]} size={16} /> {next === 'Done' ? 'Finished it' : `Move to ${next.toLowerCase()}`}
          </Button>
        )}
        {i > 0 && (
          <Button variant="quiet" onClick={() => s().update('makeProject', project.id, { status: MAKE_STATUSES[i - 1] })}>
            Back a step
          </Button>
        )}
      </div>
      {editing && <EditSheet collection="makeProject" editing={editing} onClose={() => setEditing(null)} fields={projectFields(tags)} title="Edit" removeLabel="Removed" />}
    </li>
  );
}

export default function Make() {
  const { collections } = useMind();
  const all = useLive(collections, 'makeProject');
  const tags = useMemo(() => allTags(all), [all]);
  const [picked, setPicked] = useState([]);
  const [mode, setMode] = useState('any');
  const [adding, setAdding] = useState(null);
  const chosen = picked.filter((t) => tags.includes(t));
  const board = makeBoard(filterByTags(all, chosen, mode));
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <SectionTitle
          icon="Shapes"
          sub="DIY, gifts and little projects: from an idea, to gathering what you need, to making it, to done."
          action={
            <Button variant="soft" onClick={() => setAdding({ new: true, title: '', status: 'Idea', forWhom: '', tags: [...chosen], link: '', steps: '', notes: '', images: [], materials: [] })}>
              <Icon name="Plus" size={16} /> Add an idea
            </Button>
          }
        >
          Things to make
        </SectionTitle>
        {all.length > 0 && <TagFilter tags={tags} selected={chosen} onChange={setPicked} mode={mode} onMode={setMode} label="Filter by tags" />}
      </Card>
      {!all.length && <p className="text-sm text-[color:var(--shell-muted)]">Nothing here yet. Want to jot down one thing you'd love to make?</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {board.map((col) => (
          <Card key={col.status} className="!p-4">
            <FoldHeading name={`Make column ${col.status}`} className="font-heading text-xl" wrapClass="mb-2">
              <Icon name={STATUS_ICON[col.status]} size={18} className="text-accent" /> {col.status}
              <span className="ml-auto text-sm text-muted">{col.items.length}</span>
            </FoldHeading>
            {!col.items.length && <p className="text-sm text-muted">{col.status === 'Idea' ? 'Room for a new idea.' : 'Nothing here right now.'}</p>}
            <ul className="flex flex-col gap-2">
              {col.items.map((p) => (
                <ProjectCard key={p.id} project={p} tags={tags} />
              ))}
            </ul>
          </Card>
        ))}
      </div>
      <EditSheet collection="makeProject" editing={adding} onClose={() => setAdding(null)} fields={projectFields(tags)} title="Something to make" toRecord={(d) => ({ ...d, order: Date.now() })} />
    </div>
  );
}
