import { useMemo, useState } from 'react';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Fold from '../../components/ui/Fold.jsx';
import TagFilter from '../../components/ui/TagFilter.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { toast } from '../../components/ui/toastStore.js';
import { RESEARCH_TAGS, NOTE_KINDS, noteKindLabel, DRAFT_STATUSES, researchBank, researchProjects, todoProgress } from '../../store/selectors/research.js';
import { useMind, SectionTitle, IconButton, EditSheet, chip } from './shared.jsx';

const s = () => useStore.getState();
const newId = () => `t-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const INBOX_KINDS = NOTE_KINDS.slice(0, 3);

const noteFields = (tags) => [
  { key: 'kind', label: 'Kind', type: 'select', options: NOTE_KINDS },
  { key: 'title', label: 'Title or question' },
  { key: 'link', label: 'Link', type: 'url', placeholder: 'https://' },
  { key: 'tags', label: 'Tags', type: 'tagInput', suggestions: tags, hint: 'e.g. Health, Development, Finance, Policy, Econometrics, or your own.' },
  { key: 'text', label: 'Short notes', type: 'textarea', rows: 4 },
];

const projectFields = [
  { key: 'title', label: 'Title' },
  { key: 'draftStatus', label: 'Where the draft is', type: 'select', options: DRAFT_STATUSES },
  { key: 'venues', label: 'Target venues', type: 'tagInput', suggestions: ['SANEM', 'BIDS'], hint: 'Conferences, working-paper series or journals.' },
  { key: 'link', label: 'Link to the draft (optional)', type: 'url', placeholder: 'https://' },
];

/** The fast inbox: one line, a kind, a tag or two, Enter. */
function QuickAdd() {
  const [text, setText] = useState('');
  const [kind, setKind] = useState('idea');
  const [tags, setTags] = useState([]);
  const save = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    s().add('researchNote', { kind, title: t, text: '', link: '', tags });
    toast({ message: 'Dropped in the bank. Half-baked is fine.' });
    setText('');
    setTags([]);
  };
  return (
    <form onSubmit={save} className="mb-4 flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <label htmlFor="research-quick" className="sr-only">
          A research question, dataset or paper
        </label>
        <input id="research-quick" className={`${inputClass} min-w-0 flex-1`} placeholder="A half-baked question, a dataset, a paper you skimmed…" value={text} onChange={(e) => setText(e.target.value)} />
        <label htmlFor="research-kind" className="sr-only">
          Kind
        </label>
        <select id="research-kind" className={`${inputClass} !w-auto`} value={kind} onChange={(e) => setKind(e.target.value)}>
          {INBOX_KINDS.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </select>
        <Button type="submit">
          <Icon name="Plus" size={16} /> Add
        </Button>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tags for this one">
        {RESEARCH_TAGS.map((t) => {
          const on = tags.includes(t);
          return (
            <button key={t} type="button" aria-pressed={on} onClick={() => setTags(on ? tags.filter((x) => x !== t) : [...tags, t])} className={chip(on)}>
              {t}
            </button>
          );
        })}
      </div>
    </form>
  );
}

function Bank() {
  const { collections } = useMind();
  const [kind, setKind] = useState('');
  const [picked, setPicked] = useState([]);
  const [mode, setMode] = useState('any');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const { list, total, tags } = useMemo(() => researchBank(collections, { kind, tags: picked, mode, q }), [collections, kind, picked, mode, q]);
  const usedKinds = NOTE_KINDS.filter((k) => k.value === kind || Object.values(collections.researchNote || {}).some((n) => !n.deletedAt && (n.kind || 'topic') === k.value));
  return (
    <Card>
      <SectionTitle icon="Lightbulb" sub="A fast inbox for research questions, datasets and papers. Sort them later, or never.">
        Ideas &amp; Paper Bank
      </SectionTitle>
      <QuickAdd />
      {total > 0 && (
        <div className="mb-3 flex flex-col gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show which kind">
            <button type="button" aria-pressed={!kind} onClick={() => setKind('')} className={chip(!kind)}>
              Everything
            </button>
            {usedKinds.map((k) => (
              <button key={k.value} type="button" aria-pressed={kind === k.value} onClick={() => setKind(kind === k.value ? '' : k.value)} className={chip(kind === k.value)}>
                {k.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <TagFilter tags={tags} selected={picked} onChange={setPicked} mode={mode} onMode={setMode} label="Filter ideas by tags" />
            <label htmlFor="research-search" className="sr-only">
              Search the bank
            </label>
            <input id="research-search" className={`${inputClass} min-w-0 flex-1`} placeholder="Search the bank" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      )}
      {!total && <p className="text-sm text-muted">Nothing here yet. Want to drop one small question in?</p>}
      {total > 0 && !list.length && <p className="text-sm text-muted">Nothing matches that. Try fewer filters.</p>}
      <ul className="grid gap-2 md:grid-cols-2">
        {list.map((n) => (
          <li key={n.id}>
            <button type="button" onClick={() => setEditing({ ...n, tags: n.tags || [] })} className="flex min-h-11 w-full flex-col items-start gap-1 rounded-2xl bg-surface-2 p-3 text-left hover:bg-line">
              <span className="text-xs uppercase tracking-widest text-muted">{noteKindLabel(n.kind || 'topic')}</span>
              <span className="font-semibold">{n.title || 'Untitled'}</span>
              {n.text && <span className="line-clamp-2 text-sm text-muted">{n.text}</span>}
              {(n.tags?.length > 0 || n.link) && (
                <span className="flex flex-wrap gap-1 text-xs text-muted">
                  {(n.tags || []).map((t) => (
                    <span key={t} className="rounded-full border border-line px-2">
                      {t}
                    </span>
                  ))}
                  {n.link && <span>· has a link</span>}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <EditSheet collection="researchNote" editing={editing} onClose={() => setEditing(null)} fields={noteFields(tags)} title="Edit note" removeLabel="Note removed" />
    </Card>
  );
}

/** One active paper: where the draft is, the fix list, target venues and feedback. */
function ProjectCard({ p, onEdit }) {
  const [todo, setTodo] = useState('');
  const todos = p.todos || [];
  const prog = todoProgress(p);
  const setTodos = (next) => s().update('researchProject', p.id, { todos: next });
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-surface-2 p-4">
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-heading text-xl">{p.title || 'Untitled paper'}</p>
          {p.link && /^https?:\/\//.test(p.link) && (
            <a href={p.link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm underline underline-offset-4">
              Open the draft <Icon name="ExternalLink" size={14} />
            </a>
          )}
        </div>
        <IconButton icon="Pencil" label={`Edit ${p.title || 'paper'}`} onClick={onEdit} />
      </div>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Where the draft is
        <select className={inputClass} value={p.draftStatus || DRAFT_STATUSES[0]} onChange={(e) => s().update('researchProject', p.id, { draftStatus: e.target.value })}>
          {DRAFT_STATUSES.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </label>
      <div>
        <p className="text-sm font-semibold">
          Bugs &amp; to-fix list {prog.total > 0 && <span className="font-normal text-muted">· {prog.done} of {prog.total} fixed</span>}
        </p>
        <ul className="mt-1 flex flex-col gap-1">
          {todos.map((t) => (
            <li key={t.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                className="h-5 w-5 accent-[var(--accent)]"
                checked={!!t.done}
                aria-label={`Fixed: ${t.text}`}
                onChange={(e) => setTodos(todos.map((x) => (x.id === t.id ? { ...x, done: e.target.checked } : x)))}
              />
              <span className={`flex-1 text-sm ${t.done ? 'text-muted line-through' : ''}`}>{t.text}</span>
              <IconButton icon="X" label={`Remove ${t.text}`} onClick={() => setTodos(todos.filter((x) => x.id !== t.id))} />
            </li>
          ))}
        </ul>
        <form
          className="mt-1 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!todo.trim()) return;
            setTodos([...todos, { id: newId(), text: todo.trim(), done: false }]);
            setTodo('');
          }}
        >
          <label htmlFor={`todo-${p.id}`} className="sr-only">
            Something to fix
          </label>
          <input id={`todo-${p.id}`} className={`${inputClass} min-w-0 flex-1`} placeholder="e.g. Cluster the standard errors" value={todo} onChange={(e) => setTodo(e.target.value)} />
          <Button type="submit" variant="soft">
            Add
          </Button>
        </form>
      </div>
      {(p.venues || []).length > 0 && (
        <p className="flex flex-wrap items-center gap-1 text-sm">
          <span className="font-semibold">Aiming for:</span>
          {p.venues.map((v) => (
            <span key={v} className="rounded-full border border-line px-2.5 py-0.5">
              {v}
            </span>
          ))}
        </p>
      )}
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Feedback notes
        <textarea
          rows={3}
          className={inputClass}
          placeholder="What a supervisor, reviewer or friend said"
          defaultValue={p.feedbackNotes || ''}
          key={`${p.id}-${p.feedbackNotes || ''}`}
          onBlur={(e) => e.target.value !== (p.feedbackNotes || '') && s().update('researchProject', p.id, { feedbackNotes: e.target.value })}
        />
      </label>
      <Button
        variant="quiet"
        onClick={() => {
          s().update('researchProject', p.id, { archived: !p.archived });
          toast({ message: p.archived ? 'Back on your desk.' : 'Put away in Completed. Nothing was deleted.' });
        }}
      >
        <Icon name={p.archived ? 'ArchiveRestore' : 'Archive'} size={16} /> {p.archived ? 'Bring it back' : 'Move to Completed'}
      </Button>
    </li>
  );
}

function Projects() {
  const { collections } = useMind();
  const { active, archived } = useMemo(() => researchProjects(collections), [collections]);
  const [editing, setEditing] = useState(null);
  const edit = (p) => setEditing({ ...p, venues: p.venues || [] });
  return (
    <>
      <Card>
        <SectionTitle
          icon="Microscope"
          sub="Your active papers: where the draft is, what to fix, where it's going, and what people said."
          action={
            <Button variant="soft" onClick={() => setEditing({ new: true, title: '', draftStatus: DRAFT_STATUSES[0], venues: [], link: '' })}>
              <Icon name="Plus" size={16} /> Add a paper
            </Button>
          }
        >
          Paper &amp; Research Tracker
        </SectionTitle>
        {!active.length && <p className="text-sm text-muted">Nothing here yet. Want to add the paper you're working on?</p>}
        <ul className="grid gap-3 lg:grid-cols-2">
          {active.map((p) => (
            <ProjectCard key={p.id} p={p} onEdit={() => edit(p)} />
          ))}
        </ul>
      </Card>
      {archived.length > 0 && (
        <Fold name="research-completed" title="Completed" icon="Archive" defaultOpen={false} summary={archived.map((p) => p.title || 'Untitled').join(' · ')}>
          <ul className="grid gap-3 lg:grid-cols-2">
            {archived.map((p) => (
              <ProjectCard key={p.id} p={p} onEdit={() => edit(p)} />
            ))}
          </ul>
        </Fold>
      )}
      <EditSheet
        collection="researchProject"
        editing={editing}
        onClose={() => setEditing(null)}
        fields={projectFields}
        title={editing?.new ? 'Add a paper' : 'Edit paper'}
        toRecord={(d) => (editing?.new ? { ...d, todos: [], feedbackNotes: '', archived: false, order: Date.now() } : d)}
        removeLabel="Paper removed"
      />
    </>
  );
}

/** Mind → Research: active papers on top, the ideas bank below. */
export default function Research() {
  return (
    <div className="flex flex-col gap-4">
      <Projects />
      <Bank />
    </div>
  );
}
