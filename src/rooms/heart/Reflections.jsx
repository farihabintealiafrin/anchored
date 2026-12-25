import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { useMore } from '../../components/ui/useMore.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { toast } from '../../components/ui/toastStore.js';
import RichEditor from '../../components/ui/RichEditor.jsx';
import TagInput from '../../components/ui/TagInput.jsx';
import { useStore } from '../../store/index.js';
import { useVault, saveVaultEntry } from '../../store/vault.js';
import { daysBetween } from '../../lib/days.js';
import ReactionCheckIn from './ReactionCheckIn.jsx';
import { REFLECTION_PROMPTS, RAMBLING_TAGS } from '../../data/seed/heart.js';
import { words } from '../../store/selectors/heart.js';
import { useMind, useLive, SectionTitle, IconButton, EditSheet, chip } from '../mind/shared.jsx';
import { scrubAndRemove } from './Letters.jsx';

const fields = [
  { key: 'title', label: 'Title (optional)', wide: true },
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'kind', label: 'Kind', type: 'select', options: [{ value: 'reflection', label: 'Reflection' }, { value: 'rambling', label: 'Rambling (essay or opinion)' }, { value: 'checkin', label: '1-tap check-in' }] },
  { key: 'prompt', label: 'Prompt', wide: true },
  { key: 'body', label: 'Writing', type: 'richtext' },
  { key: 'tags', label: 'Tags', type: 'tagInput', suggestions: RAMBLING_TAGS },
  { key: 'maybePublish', label: 'Maybe publish someday', type: 'checkbox' },
];

function Write({ onSaved }) {
  const { today, collections } = useMind();
  const i = Math.abs(daysBetween('2024-01-01', today));
  const prompts = [
    { kind: 'daily', text: REFLECTION_PROMPTS.daily[i % REFLECTION_PROMPTS.daily.length] },
    { kind: 'weekly', text: REFLECTION_PROMPTS.weekly[Math.floor(i / 7) % REFLECTION_PROMPTS.weekly.length] },
    { kind: 'blank', text: '' },
  ];
  const [prompt, setPrompt] = useState(prompts[0]);
  const [kind, setKind] = useState('reflection');
  const [draft, setDraft] = useState({ body: '', rich: '' });
  const [editorKey, setEditorKey] = useState(0);
  const [title, setTitle] = useState('');
  const [tags, setTags] = useState([]);
  const usedTags = useMemo(() => [...new Set([...RAMBLING_TAGS, ...Object.values(collections.reflection || {}).flatMap((r) => (r.deletedAt ? [] : r.tags || []))])], [collections.reflection]);
  // Everything written today, so a ramble and a reflection (or three) can sit side by side.
  const todays = useMemo(() => Object.values(collections.reflection || {}).filter((r) => !r.deletedAt && r.date === today).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))), [collections.reflection, today]);
  const pick = (p) => {
    setPrompt(p);
    if (p.kind === 'blank' && kind === 'reflection' && !draft.body.trim()) setKind('rambling');
    if (p.kind !== 'blank' && kind === 'rambling' && !draft.body.trim()) setKind('reflection');
  };
  return (
    <Card>
      <SectionTitle icon="PencilLine" sub="A prompt for today, one for the week, or a blank page. Write as many as you like: each one is kept on its own.">
        Write
      </SectionTitle>
      <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Prompt">
        {prompts.map((p) => (
          <button key={p.kind} type="button" aria-pressed={prompt.kind === p.kind} onClick={() => pick(p)} className={`${chip(prompt.kind === p.kind)} text-sm`}>
            {p.kind === 'daily' ? "Today's prompt" : p.kind === 'weekly' ? "This week's prompt" : 'Blank page'}
          </button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-1" role="group" aria-label="This piece is a">
        <span className="mr-1 text-sm text-muted">This one is a</span>
        {[
          ['reflection', 'Reflection'],
          ['rambling', 'Rambling'],
        ].map(([v, l]) => (
          <button key={v} type="button" aria-pressed={kind === v} onClick={() => setKind(v)} className={`${chip(kind === v)} text-sm`}>
            {l}
          </button>
        ))}
      </div>
      {prompt.text && <p className="mb-2 font-heading text-2xl">{prompt.text}</p>}
      <label htmlFor="ref-title" className="sr-only">
        Title
      </label>
      <input id="ref-title" className={`${inputClass} mb-2`} placeholder={prompt.text ? 'A title, if you like (the prompt is kept too)' : 'A title, if you like'} value={title} onChange={(e) => setTitle(e.target.value)} />
      <RichEditor key={editorKey} id="ref-body" label="Your writing" value={draft} onChange={setDraft} minHeight="11rem" />
      <div className="mt-2">
        <TagInput id="ref-tags" label="Tags" value={tags} suggestions={usedTags} onChange={setTags} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="flex-1 text-xs text-muted">{words(draft.body)} words</span>
        <Button
          disabled={!draft.body.trim()}
          onClick={() => {
            const r = useStore.getState().add('reflection', { date: today, kind, prompt: prompt.text, title: title.trim(), body: draft.body.trim(), rich: draft.rich, tags, maybePublish: false });
            setDraft({ body: '', rich: '' });
            setEditorKey((k) => k + 1);
            setTitle('');
            setTags([]);
            toast({ message: `Kept. Thank you for writing it down.${todays.length ? ` That's ${todays.length + 1} pieces today.` : ' Another one is always welcome.'}` });
            onSaved?.(r);
          }}
        >
          Keep it
        </Button>
      </div>
      {todays.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <p className="mb-2 text-xs uppercase tracking-widest text-muted">Written today</p>
          <ul className="flex flex-col gap-1">
            {todays.map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline gap-2 text-sm">
                <span className="text-xs text-muted">{format(parseISO(r.createdAt), 'HH:mm')}</span>
                <span className="rounded-full bg-surface-2 px-2 text-xs">{r.kind === 'rambling' ? 'Rambling' : r.kind === 'checkin' ? `Check-in · ${r.reaction || ''}` : 'Reflection'}</span>
                <span className="min-w-0 flex-1 truncate">{r.title || r.prompt || r.body}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

function PastMe() {
  const { collections } = useMind();
  const notes = useLive(collections, 'noteFromPastMe');
  const [editing, setEditing] = useState(null);
  return (
    <Card>
      <SectionTitle
        icon="MailOpen"
        sub="Notes you write now, for a harder day. They show on low-energy days and in the Sanctuary."
        action={
          <Button variant="soft" onClick={() => setEditing({ new: true, text: '', showOn: ['lowEnergy', 'calm'] })}>
            <Icon name="Plus" size={16} /> Note
          </Button>
        }
      >
        Notes from past me
      </SectionTitle>
      <ul className="flex flex-col gap-2">
        {notes.map((n) => (
          <li key={n.id} className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3">
            <p className="flex-1 font-heading text-lg italic">{n.text}</p>
            <IconButton icon="Pencil" label="Edit note" onClick={() => setEditing(n)} />
          </li>
        ))}
      </ul>
      {!notes.length && <p className="text-sm text-muted">Nothing here yet. What would you want to hear on a hard day?</p>}
      <EditSheet collection="noteFromPastMe" editing={editing} onClose={() => setEditing(null)} fields={[{ key: 'text', label: 'A note to yourself, for a hard day', type: 'textarea', rows: 5 }]} title={editing?.new ? 'A note from past me' : 'Edit note'} removeLabel="Note removed" />
    </Card>
  );
}

export default function Reflections() {
  const { collections } = useMind();
  const all = useLive(collections, 'reflection', (a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt).localeCompare(String(a.createdAt)));
  const [kind, setKind] = useState('all');
  const [tag, setTag] = useState(null);
  const [publish, setPublish] = useState(false);
  const [editing, setEditing] = useState(null);
  const unlocked = useVault((v) => v.status === 'unlocked');
  const tags = useMemo(() => [...new Set([...RAMBLING_TAGS, ...all.flatMap((r) => r.tags || [])])], [all]);
  const list = all.filter((r) => (kind === 'all' || r.kind === kind) && (!tag || (r.tags || []).includes(tag)) && (!publish || r.maybePublish));
  const [shown, more] = useMore(list);
  const fieldsWithTags = fields.map((f) => (f.key === 'tags' ? { ...f, suggestions: tags } : f));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <ReactionCheckIn />
      <Write />
      <Card>
        <SectionTitle icon="BookMarked" sub="Reflections, and Ramblings: essays and opinions on society, media, faith and philosophy.">
          Reflections & Ramblings
        </SectionTitle>
        <div className="-mx-1 mb-2 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Kind">
          {[
            ['all', 'All'],
            ['reflection', 'Reflections'],
            ['rambling', 'Ramblings'],
          ].map(([v, l]) => (
            <button key={v} type="button" aria-pressed={kind === v} onClick={() => setKind(v)} className={chip(kind === v)}>
              {l}
            </button>
          ))}
          <button type="button" aria-pressed={publish} onClick={() => setPublish(!publish)} className={chip(publish)}>
            Maybe publish
          </button>
        </div>
        <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Tag">
          {tags.map((t) => (
            <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)} className={`${chip(tag === t)} text-xs`}>
              {t}
            </button>
          ))}
        </div>
        {!all.length && <p className="text-sm text-muted">Nothing here yet. Want to write one small thing?</p>}
        {all.length > 0 && !list.length && <p className="text-sm text-muted">Nothing with these filters yet.</p>}
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((r) => (
            <li key={r.id} className="flex flex-col gap-1 rounded-2xl bg-surface-2 p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs uppercase tracking-widest text-muted">
                    {format(parseISO(r.date), 'd MMM yyyy')}{r.createdAt ? ` · ${format(parseISO(r.createdAt), 'HH:mm')}` : ''} · {r.kind === 'rambling' ? 'Rambling' : r.kind === 'checkin' ? `Check-in · ${r.reaction || ''}` : 'Reflection'}
                    {r.maybePublish ? ' · maybe publish' : ''}
                  </p>
                  <p className="font-heading text-xl">{r.title || r.prompt || 'Untitled'}</p>
                </div>
                <IconButton icon="Pencil" label={`Edit ${r.title || r.prompt || 'entry'}`} onClick={() => setEditing({ ...r, tags: r.tags || [] })} />
              </div>
              <p className="line-clamp-4 whitespace-pre-wrap text-sm">{r.body}</p>
              {(r.tags || []).length > 0 && <p className="text-xs text-muted">{r.tags.join(' · ')}</p>}
              {unlocked && (
                <Button
                  variant="quiet"
                  className="self-start"
                  onClick={async () => {
                    await saveVaultEntry({ kind: 'journal', date: r.date, title: r.title || r.prompt || '', body: r.body, rich: r.rich || '', themes: r.tags || [] });
                    scrubAndRemove('reflection', r.id, ['title', 'body', 'rich', 'prompt', 'tags']);
                    toast({ message: 'Moved into the Private Journal, encrypted.' });
                  }}
                >
                  Make private
                </Button>
              )}
            </li>
          ))}
        </ul>
        {more}
        {!unlocked && all.length > 0 && (
          <p className="mt-3 text-xs text-muted">
            Something too tender to keep here? <Link to="/private" className="underline underline-offset-4">Unlock the Private Journal</Link> to move it there, encrypted.
          </p>
        )}
      </Card>
      <PastMe />
      <EditSheet collection="reflection" editing={editing} onClose={() => setEditing(null)} fields={fieldsWithTags} title="Edit" removeLabel="Removed" />
    </div>
  );
}
