import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Portal from '../../components/ui/Portal.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { toast } from '../../components/ui/toastStore.js';
import RichEditor from '../../components/ui/RichEditor.jsx';
import { useStore } from '../../store/index.js';
import { useVault, saveVaultEntry } from '../../store/vault.js';
import { OPENING_LINE, LETTER_GROUPS, LETTER_STATUSES, ARCHIVE_SOURCES } from '../../data/seed/heart.js';
import { words, isSealed, lettersSorted, someoneToWriteTo, composePost } from '../../store/selectors/heart.js';
import { useMind, useLive, SectionTitle, IconButton, EditSheet, chip } from '../mind/shared.jsx';

const SNAPSHOT_GAP = 10 * 60 * 1000;
const fmtAt = (iso) => format(parseISO(iso), 'd MMM yyyy, h:mm a');
const GRATITUDE = 'Dear ___,\n\nI have been meaning to tell you how much you mattered when…\n\n';

export function newLetter(fields = {}) {
  return useStore.getState().add('letter', { title: '', personIds: [], groups: [], status: 'Drafting', kind: 'letter', openOn: '', body: '', history: [], ...fields });
}

/** Keeps a timestamped copy now and then, so she can look back or restore. */
function snapshot(letter, force = false) {
  const history = letter.history || [];
  const last = history.at(-1);
  if (!letter.body?.trim() || (last?.body === letter.body && (last?.rich || '') === (letter.rich || ''))) return;
  if (!force && last && Date.now() - Date.parse(last.at) < SNAPSHOT_GAP) return;
  useStore.getState().update('letter', letter.id, { history: [...history, { at: new Date().toISOString(), words: words(letter.body), body: letter.body, rich: letter.rich || '' }].slice(-30) });
}

/** Removes a letter's words from the normal store before it is deleted, once it is safely in the vault. */
export function scrubAndRemove(collection, id, fields) {
  const s = useStore.getState();
  s.update(collection, id, Object.fromEntries(fields.map((f) => [f, Array.isArray(s.collections[collection][id][f]) ? [] : ''])));
  s.remove(collection, id, { label: 'Moved to the Private Journal', silent: true });
}

function WritingMode({ value, onChange, onClose, title }) {
  // value is { body, rich }.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex flex-col bg-[var(--bg)] text-ink" role="dialog" aria-modal="true" aria-label={`Writing: ${title || 'a letter'}`}>
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 py-6">
          <div className="mb-3 flex items-center gap-2 text-sm text-[color:var(--shell-muted)]">
            <span className="flex-1">{words(value.body)} words · saved as you write</span>
            <Button variant="soft" onClick={onClose}>
              Done
            </Button>
          </div>
          <RichEditor id="focus-writing" label="Letter" value={value} onChange={onChange} autoFocus className="flex-1 bg-surface text-xl" minHeight="60vh" />
        </div>
      </div>
    </Portal>
  );
}

function LetterEditor({ letter, onClose }) {
  const { collections, today } = useMind();
  const people = useLive(collections, 'person');
  const [draft, setDraft] = useState({ body: letter.body || '', rich: letter.rich || '' });
  const [editorKey, setEditorKey] = useState(0);
  const body = draft.body;
  const [focus, setFocus] = useState(false);
  const unlocked = useVault((v) => v.status === 'unlocked');
  const s = useStore.getState;
  const save = (patch) => s().update('letter', letter.id, patch);
  const latest = useRef(letter);
  latest.current = letter;
  const changed = (d) => d.body !== (latest.current.body || '') || (d.rich || '') !== (latest.current.rich || '');
  // Autosave: quietly, a moment after she stops typing.
  useEffect(() => {
    if (!changed(draft)) return undefined;
    const t = setTimeout(() => save({ body: draft.body, rich: draft.rich }), 700);
    return () => clearTimeout(t);
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(
    () => () => {
      const cur = useStore.getState().collections.letter?.[letter.id];
      if (cur && !cur.deletedAt) snapshot(cur);
    },
    [letter.id]
  );
  const flush = () => {
    if (changed(draft)) save({ body: draft.body, rich: draft.rich });
  };
  const sealed = isSealed(letter, today);
  const toggleIn = (key, v) => save({ [key]: (letter[key] || []).includes(v) ? letter[key].filter((x) => x !== v) : [...(letter[key] || []), v] });

  const moveToVault = async () => {
    flush();
    const cur = s().collections.letter[letter.id];
    const names = (cur.personIds || []).map((id) => collections.person?.[id]?.name).filter(Boolean);
    await saveVaultEntry({ kind: 'letter', date: today, title: cur.title, body: draft.body, rich: draft.rich, to: names.join(', '), groups: cur.groups || [], status: 'Kept private', history: cur.history || [] });
    scrubAndRemove('letter', letter.id, ['title', 'body', 'rich', 'history']);
    toast({ message: 'Moved into the Private Journal, encrypted.' });
    onClose();
  };

  if (sealed) {
    return (
      <Card>
        <button type="button" onClick={onClose} className="mb-2 flex min-h-11 items-center gap-1 text-sm font-semibold">
          <Icon name="ChevronLeft" size={16} /> Letters
        </button>
        <p className="font-heading text-2xl">{letter.title || 'A letter to future you'}</p>
        <p className="mt-2 flex items-center gap-2 text-sm">
          <Icon name="Lock" size={16} className="text-accent" /> Sealed until {format(parseISO(letter.openOn), 'd MMMM yyyy')}. It will open itself then.
        </p>
      </Card>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card>
        <button type="button" onClick={() => (flush(), onClose())} className="mb-2 flex min-h-11 items-center gap-1 text-sm font-semibold">
          <Icon name="ChevronLeft" size={16} /> Letters
        </button>
        <label htmlFor="letter-title" className="sr-only">
          Title
        </label>
        <input id="letter-title" key={letter.id} className={`${inputClass} font-heading text-2xl`} placeholder="A title, or who it's for" defaultValue={letter.title} onBlur={(e) => e.target.value !== letter.title && save({ title: e.target.value })} />
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Status
            <select className={inputClass} value={letter.status || 'Drafting'} onChange={(e) => save({ status: e.target.value, sentOn: e.target.value === 'Sent' ? letter.sentOn || today : letter.sentOn || '' })}>
              {LETTER_STATUSES.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Kind
            <select className={inputClass} value={letter.kind || 'letter'} onChange={(e) => save({ kind: e.target.value })}>
              <option value="letter">A letter</option>
              <option value="future">To Future Fariha (time capsule)</option>
            </select>
          </label>
          {letter.kind === 'future' && (
            <label className="flex flex-col gap-1 text-sm font-semibold md:col-span-2">
              Open on
              <input type="date" min={today} className={`${inputClass} !w-auto`} value={letter.openOn || ''} onChange={(e) => save({ openOn: e.target.value })} />
              {letter.openOn && (
                <Button
                  variant="soft"
                  className="mt-1 self-start"
                  onClick={() => {
                    flush();
                    save({ sealed: true, status: 'Kept private' });
                    toast({ message: `Sealed until ${format(parseISO(letter.openOn), 'd MMMM yyyy')}. Future you will find it.` });
                    onClose();
                  }}
                >
                  <Icon name="Lock" size={16} /> Seal it until then
                </Button>
              )}
            </label>
          )}
        </div>
        <p className="mb-1 mt-3 text-sm font-semibold">For</p>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Who it's for">
          {people.map((p) => (
            <button key={p.id} type="button" aria-pressed={(letter.personIds || []).includes(p.id)} onClick={() => toggleIn('personIds', p.id)} className={`${chip((letter.personIds || []).includes(p.id))} text-sm`}>
              {p.name}
            </button>
          ))}
          {LETTER_GROUPS.map((g) => (
            <button key={g} type="button" aria-pressed={(letter.groups || []).includes(g)} onClick={() => toggleIn('groups', g)} className={`${chip((letter.groups || []).includes(g))} text-sm`}>
              {g}
            </button>
          ))}
          <button type="button" aria-pressed={!!letter.toSelf} onClick={() => save({ toSelf: !letter.toSelf })} className={`${chip(!!letter.toSelf)} text-sm`}>
            Me, too
          </button>
        </div>
        <p className="mt-1 text-xs text-muted">Choose as many as it's for. "Me, too" keeps it with your letters to yourself as well.</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Written on
            <input type="date" className={inputClass} value={letter.writtenOn || ''} onChange={(e) => save({ writtenOn: e.target.value, dateGuessed: false })} />
            {letter.dateGuessed && (
              <span className="flex flex-wrap items-center gap-2 text-xs font-normal text-muted">
                <Icon name="CalendarClock" size={14} /> Date guessed when it was brought in. It may not be exact.
                <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => save({ dateGuessed: false })}>
                  It's right
                </button>
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Originally from
            <select className={inputClass} value={letter.source || ''} onChange={(e) => save({ source: e.target.value })}>
              {['', ...ARCHIVE_SOURCES].map((x) => (
                <option key={x} value={x}>
                  {x || 'Written here'}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Card>
      <Card>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <p className="flex-1 text-sm text-muted">{words(body)} words · saved as you write</p>
          <Button variant="soft" onClick={() => setFocus(true)}>
            <Icon name="PencilLine" size={16} /> Writing mode
          </Button>
        </div>
        <RichEditor key={editorKey} id="letter-body" label="Letter" value={draft} onChange={setDraft} onBlur={flush} placeholder="Dear…" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="ghost"
            onClick={() => {
              flush();
              snapshot({ ...s().collections.letter[letter.id], ...draft }, true);
              toast({ message: 'Version kept.' });
            }}
          >
            <Icon name="History" size={16} /> Keep this version
          </Button>
          {unlocked ? (
            <Button variant="ghost" onClick={moveToVault}>
              <Icon name="Lock" size={16} /> Move to the Private Journal
            </Button>
          ) : (
            <Link to="/private" className="inline-flex min-h-11 items-center gap-1 px-2 text-sm text-muted underline underline-offset-4">
              Unlock the Private Journal to keep this one encrypted
            </Link>
          )}
          <Button
            variant="quiet"
            className="ml-auto"
            onClick={() => {
              s().remove('letter', letter.id, { label: 'Letter removed' });
              onClose();
            }}
          >
            Remove
          </Button>
        </div>
      </Card>
      {(letter.history || []).length > 0 && (
        <Card>
          <SectionTitle icon="History" sub="Kept as you write, every ten minutes or when you ask.">
            Edit history
          </SectionTitle>
          <ul className="flex flex-col gap-1 text-sm">
            {[...letter.history].reverse().map((h) => (
              <li key={h.at} className="flex flex-wrap items-center gap-2">
                <span className="flex-1">
                  {fmtAt(h.at)} <span className="text-muted">· {h.words} words</span>
                </span>
                <Button
                  variant="quiet"
                  onClick={() => {
                    snapshot({ ...letter, ...draft }, true);
                    setDraft({ body: h.body, rich: h.rich || '' });
                    setEditorKey((k) => k + 1);
                    save({ body: h.body, rich: h.rich || '' });
                  }}
                >
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {focus && (
        <WritingMode
          value={draft}
          title={letter.title}
          onChange={setDraft}
          onClose={() => {
            setFocus(false);
            setEditorKey((k) => k + 1);
            flush();
          }}
        />
      )}
    </div>
  );
}

const personFields = [
  { key: 'name', label: 'Name' },
  { key: 'groups', label: 'Groups', type: 'tags', options: LETTER_GROUPS },
  { key: 'notes', label: 'Notes', type: 'textarea', rows: 2 },
];

function People() {
  const { collections } = useMind();
  const people = useLive(collections, 'person');
  const [editing, setEditing] = useState(null);
  return (
    <Card>
      <SectionTitle
        icon="Heart"
        sub="The people you write to. Only you add them."
        action={
          <Button variant="soft" onClick={() => setEditing({ new: true, name: '', groups: [], notes: '' })}>
            <Icon name="Plus" size={16} /> Person
          </Button>
        }
      >
        People
      </SectionTitle>
      {!people.length && <p className="text-sm text-muted">Nothing here yet. Who would you love to write to?</p>}
      <ul className="flex flex-wrap gap-1">
        {people.map((p) => (
          <li key={p.id} className="flex items-center rounded-full bg-surface-2 pl-3 text-sm">
            {p.name}
            {(p.groups || []).length > 0 && <span className="ml-1 text-xs text-muted">· {p.groups.join(', ')}</span>}
            <IconButton icon="Pencil" label={`Edit ${p.name}`} onClick={() => setEditing({ ...p, groups: p.groups || [] })} />
          </li>
        ))}
      </ul>
      <EditSheet collection="person" editing={editing} onClose={() => setEditing(null)} fields={personFields} title={editing?.new ? 'Add a person' : 'Edit'} removeLabel="Removed" />
    </Card>
  );
}

function Appreciation() {
  const { collections } = useMind();
  const posts = useLive(collections, 'appreciationPost');
  const people = useLive(collections, 'person');
  const [openId, setOpenId] = useState(null);
  const post = posts.find((p) => p.id === openId) || null;
  const save = (patch) => useStore.getState().update('appreciationPost', post.id, patch);
  const lines = post?.lines || [];
  const setLine = (id, patch) => save({ lines: lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) });
  const text = post ? composePost(post) : '';
  return (
    <Card>
      <SectionTitle
        icon="MessageSquareQuote"
        sub="For the loud-love post you've wanted to write. One line for each person, composed into one post to copy. Nothing is posted from here."
        action={
          <Button
            variant="soft"
            onClick={() => {
              const p = useStore.getState().add('appreciationPost', { title: 'Loud love', intro: '', lines: [], outro: '' });
              setOpenId(p.id);
            }}
          >
            <Icon name="Plus" size={16} /> New post
          </Button>
        }
      >
        Appreciation post builder
      </SectionTitle>
      {posts.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1">
          {posts.map((p) => (
            <button key={p.id} type="button" aria-pressed={openId === p.id} onClick={() => setOpenId(openId === p.id ? null : p.id)} className={`${chip(openId === p.id)} text-sm`}>
              {p.title || 'A post'}
            </button>
          ))}
        </div>
      )}
      {post && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Opening
              <textarea key={`${post.id}-i`} rows={2} className={`${inputClass} font-normal`} defaultValue={post.intro} onBlur={(e) => save({ intro: e.target.value })} />
            </label>
            {lines.map((l, i) => (
              <div key={l.id} className="flex flex-col gap-1 rounded-2xl bg-surface-2 p-3">
                <div className="flex items-center gap-2">
                  <label className="sr-only" htmlFor={`n-${l.id}`}>
                    Person {i + 1}
                  </label>
                  <input id={`n-${l.id}`} list="people-names" className={`${inputClass} min-w-0 flex-1`} placeholder="Name" defaultValue={l.name} onBlur={(e) => setLine(l.id, { name: e.target.value })} />
                  <IconButton icon="X" label={`Remove line ${i + 1}`} onClick={() => save({ lines: lines.filter((x) => x.id !== l.id) })} />
                </div>
                <label className="sr-only" htmlFor={`w-${l.id}`}>
                  Why they matter
                </label>
                <textarea id={`w-${l.id}`} rows={2} className={inputClass} placeholder="Why they matter, in one line" defaultValue={l.why} onBlur={(e) => setLine(l.id, { why: e.target.value })} />
              </div>
            ))}
            <datalist id="people-names">
              {people.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
            <Button variant="soft" className="self-start" onClick={() => save({ lines: [...lines, { id: `l-${Date.now().toString(36)}`, name: '', why: '' }] })}>
              <Icon name="Plus" size={16} /> A person
            </Button>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Closing
              <textarea key={`${post.id}-o`} rows={2} className={`${inputClass} font-normal`} defaultValue={post.outro} onBlur={(e) => save({ outro: e.target.value })} />
            </label>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold">Preview</p>
            <div className="whitespace-pre-wrap rounded-2xl bg-surface-2 p-4 font-heading text-lg">{text || <span className="text-muted">Your post appears here as you write.</span>}</div>
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={!text}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(text);
                    toast({ message: 'Copied. Paste it wherever you like.' });
                  } catch {
                    toast({ message: 'Copying was blocked here. You can select the preview and copy it.' });
                  }
                }}
              >
                Copy the post
              </Button>
              <Button variant="quiet" onClick={() => (useStore.getState().remove('appreciationPost', post.id, { label: 'Post removed' }), setOpenId(null))}>
                Remove
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function Letters() {
  const { collections, today } = useMind();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const all = useMemo(() => lettersSorted(collections), [collections]);
  const [status, setStatus] = useState('all');
  const [forWhom, setForWhom] = useState('');
  const nudge = useMemo(() => someoneToWriteTo(collections, today), [collections, today]);
  const openId = params.get('l');
  const open = openId && collections.letter?.[openId];
  const people = collections.person || {};

  useEffect(() => {
    if (params.get('new') === 'gratitude') {
      const l = newLetter({ title: 'A gratitude letter', body: GRATITUDE });
      setParams({ l: l.id }, { replace: true });
    }
    if (params.get('new') === 'letter') setParams({ l: newLetter({ writtenOn: today }).id }, { replace: true });
  }, [params, setParams]); // eslint-disable-line react-hooks/exhaustive-deps

  if (open && !open.deletedAt) return <LetterEditor letter={open} onClose={() => navigate('/heart')} />;

  const list = all.filter(
    (l) =>
      (status === 'all' || (status === 'future' ? l.kind === 'future' : l.status === status)) &&
      (!forWhom || (forWhom === 'me' ? l.toSelf || (l.groups || []).some((g) => g === 'Future Self' || g === 'Past Self') : forWhom.startsWith('g:') ? (l.groups || []).includes(forWhom.slice(2)) : (l.personIds || []).includes(forWhom)))
  );
  const livePeople = Object.values(people).filter((p) => !p.deletedAt).sort((a, b) => a.name.localeCompare(b.name));
  const start = (fields) => setParams({ l: newLetter(fields).id });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <blockquote className="px-1 font-heading text-2xl italic leading-snug text-[color:var(--shell-text)]">“{OPENING_LINE}”</blockquote>
      {nudge && (
        <Card>
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <Icon name="MailOpen" size={18} className="text-accent" />
            <span className="flex-1">
              Someone to write to this week: <strong>{nudge.person.name}</strong>
              {nudge.last ? `, last written ${format(parseISO(nudge.last), 'd MMM')}` : ", you haven't written yet"}.
            </span>
            <Button variant="soft" onClick={() => start({ personIds: [nudge.person.id], title: `For ${nudge.person.name}` })}>
              Write to {nudge.person.name}
            </Button>
          </p>
        </Card>
      )}
      <Card>
        <SectionTitle
          icon="MailOpen"
          sub="Drafts, sent letters and letters to Future Fariha, which stay sealed until their day."
          action={
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => start({})}>
                <Icon name="PencilLine" size={16} /> Write
              </Button>
              <Button variant="soft" onClick={() => start({ kind: 'future', groups: ['Future Self'], title: 'To Future Fariha' })}>
                <Icon name="Hourglass" size={16} /> To future me
              </Button>
            </div>
          }
        >
          Letters
        </SectionTitle>
        <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Show letters">
          {['all', ...LETTER_STATUSES, 'future'].map((x) => (
            <button key={x} type="button" aria-pressed={status === x} onClick={() => setStatus(x)} className={chip(status === x)}>
              {x === 'all' ? 'All' : x === 'future' ? 'Time capsule' : x}
            </button>
          ))}
        </div>
        <label htmlFor="letters-for" className="mb-3 flex max-w-xs flex-col gap-1 text-xs font-semibold">
          For
          <select id="letters-for" className={`${inputClass} text-sm`} value={forWhom} onChange={(e) => setForWhom(e.target.value)}>
            <option value="">Everyone</option>
            <option value="me">Me (including letters that are for someone else too)</option>
            {livePeople.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            {LETTER_GROUPS.filter((g) => g !== 'Future Self' && g !== 'Past Self').map((g) => (
              <option key={g} value={`g:${g}`}>
                {g}
              </option>
            ))}
          </select>
        </label>
        {!all.length && <p className="text-sm text-muted">Nothing here yet. Want to write one small thing to someone you love?</p>}
        {all.length > 0 && !list.length && <p className="text-sm text-muted">No letters here yet.</p>}
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((l) => {
            const sealed = isSealed(l, today);
            const to = [...(l.personIds || []).map((id) => people[id]?.name).filter(Boolean), ...(l.groups || []), ...(l.toSelf ? ['me'] : [])];
            return (
              <li key={l.id}>
                <button type="button" onClick={() => setParams({ l: l.id })} className="flex min-h-11 w-full flex-col items-start gap-1 rounded-2xl bg-surface-2 p-4 text-left hover:bg-line">
                  <span className="text-xs uppercase tracking-widest text-muted">{sealed ? 'Sealed' : l.status || 'Drafting'}</span>
                  <span className="font-heading text-xl">{l.title || 'Untitled letter'}</span>
                  {to.length > 0 && <span className="text-sm">For {to.join(', ')}</span>}
                  <span className="text-xs text-muted">
                    {sealed ? (
                      <>
                        <Icon name="Lock" size={12} className="mr-1" />
                        Opens {format(parseISO(l.openOn), 'd MMM yyyy')}
                      </>
                    ) : (
                      `${words(l.body)} words · ${format(parseISO(l.writtenOn || l.updatedAt), 'd MMM yyyy')}${l.dateGuessed ? ' (date guessed)' : ''}${l.source ? ` · from ${l.source}` : ''}`
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>
      <People />
      <Appreciation />
    </div>
  );
}
