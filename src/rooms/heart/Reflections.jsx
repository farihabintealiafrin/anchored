import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { useStore } from '../../store/index.js';
import { useVault, saveVaultEntry } from '../../store/vault.js';
import { daysBetween } from '../../lib/days.js';
import { REFLECTION_PROMPTS, RAMBLING_TAGS } from '../../data/seed/heart.js';
import { words } from '../../store/selectors/heart.js';
import { useMind, useLive, SectionTitle, IconButton, EditSheet, chip } from '../mind/shared.jsx';
import { scrubAndRemove } from './Letters.jsx';

const fields = [
  { key: 'title', label: 'Title (optional)', wide: true },
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'kind', label: 'Kind', type: 'select', options: [{ value: 'reflection', label: 'Reflection' }, { value: 'rambling', label: 'Rambling (essay or opinion)' }] },
  { key: 'prompt', label: 'Prompt', wide: true },
  { key: 'body', label: 'Writing', type: 'textarea', rows: 10 },
  { key: 'tags', label: 'Tags', type: 'tags', options: RAMBLING_TAGS },
  { key: 'maybePublish', label: 'Maybe publish someday', type: 'checkbox' },
];

function Write({ onSaved }) {
  const { today } = useMind();
  const i = Math.abs(daysBetween('2024-01-01', today));
  const prompts = [
    { kind: 'daily', text: REFLECTION_PROMPTS.daily[i % REFLECTION_PROMPTS.daily.length] },
    { kind: 'weekly', text: REFLECTION_PROMPTS.weekly[Math.floor(i / 7) % REFLECTION_PROMPTS.weekly.length] },
    { kind: 'blank', text: '' },
  ];
  const [prompt, setPrompt] = useState(prompts[0]);
  const [body, setBody] = useState('');
  const [title, setTitle] = useState('');
  return (
    <Card>
      <SectionTitle icon="PencilLine" sub="A prompt for today, one for the week, or a blank page.">
        Write
      </SectionTitle>
      <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Prompt">
        {prompts.map((p) => (
          <button key={p.kind} type="button" aria-pressed={prompt.kind === p.kind} onClick={() => setPrompt(p)} className={`${chip(prompt.kind === p.kind)} text-sm`}>
            {p.kind === 'daily' ? "Today's prompt" : p.kind === 'weekly' ? "This week's prompt" : 'Blank page'}
          </button>
        ))}
      </div>
      {prompt.text && <p className="mb-2 font-heading text-2xl">{prompt.text}</p>}
      {!prompt.text && (
        <>
          <label htmlFor="ref-title" className="sr-only">
            Title
          </label>
          <input id="ref-title" className={`${inputClass} mb-2`} placeholder="A title, if you like" value={title} onChange={(e) => setTitle(e.target.value)} />
        </>
      )}
      <label htmlFor="ref-body" className="sr-only">
        Your writing
      </label>
      <textarea id="ref-body" rows={8} className={`${inputClass} font-heading text-lg leading-relaxed`} value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="flex-1 text-xs text-muted">{words(body)} words</span>
        <Button
          disabled={!body.trim()}
          onClick={() => {
            const r = useStore.getState().add('reflection', { date: today, kind: prompt.kind === 'blank' ? 'rambling' : 'reflection', prompt: prompt.text, title: title.trim(), body: body.trim(), tags: [], maybePublish: false });
            setBody('');
            setTitle('');
            toast({ message: 'Kept. Thank you for writing it down.' });
            onSaved?.(r);
          }}
        >
          Keep it
        </Button>
      </div>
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
  const fieldsWithTags = fields.map((f) => (f.key === 'tags' ? { ...f, options: tags } : f));
  return (
    <div className="flex min-w-0 flex-col gap-4">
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
          {list.map((r) => (
            <li key={r.id} className="flex flex-col gap-1 rounded-2xl bg-surface-2 p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs uppercase tracking-widest text-muted">
                    {format(parseISO(r.date), 'd MMM yyyy')} · {r.kind === 'rambling' ? 'Rambling' : 'Reflection'}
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
                    await saveVaultEntry({ kind: 'journal', date: r.date, title: r.title || r.prompt || '', body: r.body, themes: r.tags || [] });
                    scrubAndRemove('reflection', r.id, ['title', 'body', 'prompt', 'tags']);
                    toast({ message: 'Moved into the Private Journal, encrypted.' });
                  }}
                >
                  Make private
                </Button>
              )}
            </li>
          ))}
        </ul>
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
