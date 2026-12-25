import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Fuse from 'fuse.js';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { ImageStrip } from '../../components/ui/ImageAttach.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { useStore } from '../../store/index.js';
import { useVault, saveVaultEntry } from '../../store/vault.js';
import { ARCHIVE_THEMES, ARCHIVE_SOURCES } from '../../data/seed/heart.js';
import { entryKey } from '../../lib/archiveImport.js';
import { byYear, allWriting, filterWriting, writingCounts, WRITING_TYPES, processLaterList } from '../../store/selectors/heart.js';
import Fold from '../../components/ui/Fold.jsx';
import { allTags, filterByTags } from '../../store/selectors/tags.js';
import TagFilter from '../../components/ui/TagFilter.jsx';
import Portal from '../../components/ui/Portal.jsx';
import RichText from '../../components/ui/RichText.jsx';
import { onThisDay } from '../../store/selectors/reviews.js';
import { useMind, SectionTitle, IconButton, EditSheet, chip } from '../mind/shared.jsx';

const fmt = (d) => format(parseISO(d), 'EEEE d MMMM yyyy');
const PAGE = 60;

/** Fuzzy search across titles, text and themes. Private Journal entries are never in here. */
export function searchArchive(entries, q) {
  if (!q.trim()) return entries;
  const fuse = new Fuse(entries, { keys: [{ name: 'title', weight: 2 }, 'body', 'themes', 'era', 'source'], threshold: 0.34, ignoreLocation: true, minMatchCharLength: 2 });
  return fuse.search(q.trim()).map((r) => r.item);
}

/** Finds people by name (any case), adding the ones she hasn't added yet. Returns their ids. */
export function peopleFor(names) {
  const s = useStore.getState();
  return names.map((name) => {
    const found = Object.values(s.collections.person || {}).find((p) => !p.deletedAt && p.name.trim().toLowerCase() === name.trim().toLowerCase());
    return (found || s.add('person', { name: name.trim(), groups: [], notes: '' })).id;
  });
}

const letterKey = (l) => `${l.writtenOn || ''}|${(l.title || '').slice(0, 40)}|${String(l.body || '').slice(0, 80)}`;

/**
 * Adds new entries. Journal pieces go to the archive, letters to Letters (with their recipients,
 * and "to myself" when it is both). Anything marked private goes into the encrypted Private Journal.
 */
export async function importEntries(collections, entries, { vaultOpen, status = 'Ready' }) {
  const seen = new Set(Object.values(collections.archiveEntry || {}).filter((e) => !e.deletedAt).map((e) => entryKey(e)));
  const seenLetters = new Set(Object.values(collections.letter || {}).filter((l) => !l.deletedAt).map(letterKey));
  let added = 0;
  let letters = 0;
  let privateAdded = 0;
  let skipped = 0;
  let privateSkipped = 0;
  const fresh = [];
  const s = useStore.getState();
  for (const e of entries) {
    const isLetter = e.type === 'letter';
    const letterTitle = e.title || (e.to?.length ? `For ${e.to.join(', ')}` : 'A letter');
    const key = isLetter ? letterKey({ writtenOn: e.date, title: letterTitle, body: e.body }) : entryKey(e);
    const pool = isLetter ? seenLetters : seen;
    if (pool.has(key)) {
      skipped++;
      continue;
    }
    pool.add(key);
    if (e.private) {
      if (!vaultOpen) {
        privateSkipped++;
        continue;
      }
      const to = [...(e.to || []), ...(e.toSelf ? ['myself'] : [])].join(', ');
      await saveVaultEntry(isLetter ? { ...e, kind: 'letter', to, history: [] } : { ...e, kind: 'archive' });
      privateAdded++;
    } else if (isLetter) {
      s.add('letter', {
        title: letterTitle,
        body: e.body,
        personIds: peopleFor(e.to || []),
        groups: [],
        toSelf: !!e.toSelf,
        status,
        kind: 'letter',
        openOn: '',
        history: [],
        source: e.source || '',
        writtenOn: e.date,
        dateGuessed: !!e.dateGuessed,
        themes: e.themes || [],
        imported: true,
      });
      letters++;
    } else fresh.push(e);
  }
  for (const { type: _t, to: _to, toSelf: _s, ...e } of fresh) {
    s.add('archiveEntry', { ...e, private: false, thenNow: [] });
    added++;
  }
  return { added, letters, privateAdded, skipped, privateSkipped };
}

/** One place to bring writing in: the Bring in writing tab reads every kind of file, archive.local.json included. */
function ImportLink() {
  return (
    <Card>
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <Icon name="FileUp" size={18} className="text-accent" />
        <span className="flex-1">Old journals, Word files, Keep notes, or archive.local.json from the helper script?</span>
        <Link to="/heart/import" className="inline-flex min-h-11 items-center rounded-full bg-surface-2 px-4 font-semibold hover:bg-line">
          Bring in writing
        </Link>
      </p>
    </Card>
  );
}

function Themes() {
  const { settings } = useMind();
  const themes = settings.archiveThemes || ARCHIVE_THEMES;
  const [v, setV] = useState('');
  const save = (list) => useStore.getState().setSingleton('settings', { archiveThemes: list });
  return (
    <details className="rounded-2xl bg-surface-2 p-3">
      <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Edit theme tags</summary>
      <ul className="mb-2 flex flex-wrap gap-1">
        {themes.map((t) => (
          <li key={t} className="flex items-center rounded-full bg-surface pl-3 text-sm">
            {t}
            <IconButton icon="X" label={`Remove the theme ${t}`} onClick={() => save(themes.filter((x) => x !== t))} />
          </li>
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (v.trim() && !themes.includes(v.trim())) save([...themes, v.trim()]);
          setV('');
        }}
      >
        <label htmlFor="theme-add" className="sr-only">
          A new theme
        </label>
        <input id="theme-add" className={`${inputClass} min-w-0 flex-1`} placeholder="A new theme" value={v} onChange={(e) => setV(e.target.value)} />
        <Button type="submit" variant="soft">
          Add
        </Button>
      </form>
    </details>
  );
}

const ONE = { journal: 'Journal', reflection: 'Reflection', rambling: 'Rambling', checkin: 'Check-in', letter: 'Letter', faith: 'Faith reflection', note: 'Note from past me', private: 'Private' };
const PRIVATE_KIND = { journal: 'journal', archive: 'archive entry', letter: 'letter' };
const INCLUDE_KEY = 'anchored.writing.includePrivate';
const readInclude = () => {
  try {
    return localStorage.getItem(INCLUDE_KEY) === '1';
  } catch {
    return false;
  }
};

/** "Journal · 14:05", "Private · letter", with "date guessed" when it is. */
function metaLine(x, { withDate = false } = {}) {
  return [
    withDate && x.date ? `${fmt(x.date)}${x.dateGuessed ? ' (date guessed)' : ''}` : '',
    !withDate && x.date ? `${format(parseISO(x.date), 'd MMM')}${x.dateGuessed ? ' · date guessed' : ''}` : '',
    x.time,
    x.type === 'private' ? `Private ${PRIVATE_KIND[x.privateKind] || 'entry'}` : ONE[x.type],
    x.era,
    (x.thenNow || []).length ? 'Then & Now' : '',
    (x.images || []).length ? `${x.images.length} picture${x.images.length === 1 ? '' : 's'}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Small pills: where an imported piece came from, a check-in's reaction, and a Process Later pin. */
function Pills({ x }) {
  const source = x.source && x.source !== 'Anchored' ? x.source : '';
  if (!source && !x.reaction && !x.processLater) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {x.reaction && <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-accent-ink">{x.reaction}</span>}
      {source && <span className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">{source}</span>}
      {x.processLater && (
        <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs text-muted">
          <Icon name="Pin" size={10} /> Process later
        </span>
      )}
    </span>
  );
}

/** Fuzzy search across every kind of writing. */
export function searchWriting(items, q) {
  if (!q.trim()) return items;
  return new Fuse(items, { keys: [{ name: 'title', weight: 2 }, 'body', 'tags', 'era', 'source'], threshold: 0.34, ignoreLocation: true, minMatchCharLength: 2 })
    .search(q.trim())
    .map((r) => r.item);
}

function Reader({ list, index, setIndex, onEdit }) {
  const { today } = useMind();
  const navigate = useNavigate();
  const x = list[index];
  const [reply, setReply] = useState('');
  useEffect(() => {
    const onKey = (ev) => {
      if (ev.key === 'Escape') setIndex(null);
      if (ev.key === 'ArrowRight' && index < list.length - 1) setIndex(index + 1);
      if (ev.key === 'ArrowLeft' && index > 0) setIndex(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, list.length, setIndex]);
  if (!x) return null;
  const editable = x.collection === 'archiveEntry' || x.collection === 'reflection';
  return (
    <Portal>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--bg)] text-ink" role="dialog" aria-modal="true" aria-label="Reading mode">
        <div className="mx-auto max-w-2xl px-6 py-8 sm:px-10">
          <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-[color:var(--shell-muted)]">
            <span className="flex-1">
              {index + 1} of {list.length}
            </span>
            {editable && (
              <Button variant="ghost" aria-pressed={!!x.processLater} onClick={() => useStore.getState().update(x.collection, x.id, { processLater: !x.processLater })}>
                <Icon name={x.processLater ? 'PinOff' : 'Pin'} size={16} /> {x.processLater ? 'Unpin' : 'Process later'}
              </Button>
            )}
            {editable ? (
              <Button variant="ghost" onClick={() => onEdit(x)}>
                <Icon name="Pencil" size={16} /> Edit
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => (setIndex(null), navigate(x.to))}>
                <Icon name="ExternalLink" size={16} /> Open where it lives
              </Button>
            )}
            <Button variant="soft" onClick={() => setIndex(null)}>
              Close
            </Button>
          </div>
          <article className="rounded-3xl bg-surface p-6 sm:p-10">
            <p className="flex flex-wrap items-center gap-1 text-xs uppercase tracking-widest text-muted">
              {x.private && <Icon name="Lock" size={12} className="text-accent" />}
              {metaLine(x, { withDate: true })}
            </p>
            <div className="mt-2">
              <Pills x={x} />
            </div>
            {x.title && <h2 className="mt-2 font-heading text-3xl">{x.title}</h2>}
            {x.sealed ? (
              <p className="mt-4 flex items-center gap-2">
                <Icon name="Lock" size={16} className="text-accent" /> Sealed until {fmt(x.openOn)}. It will open itself then.
              </p>
            ) : (
              <RichText record={x} className="mt-4 font-heading text-xl leading-relaxed" />
            )}
            {(x.images || []).length > 0 && (
              <div className="mt-4">
                <ImageStrip images={x.images} />
              </div>
            )}
            {(x.tags || []).length > 0 && <p className="mt-4 text-sm text-muted">{x.tags.join(' · ')}</p>}
            {x.collection === 'archiveEntry' && (
              <section className="mt-8 border-t border-line pt-4" aria-label="Then and now">
                <h3 className="font-heading text-2xl">Then & Now</h3>
                <p className="text-sm text-muted">Coming back to this later? Your reply stays with the entry, dated, so both live in one place.</p>
                {(x.thenNow || []).map((t) => (
                  <div key={t.at} className="mt-3 rounded-2xl bg-surface-2 p-3">
                    <p className="text-xs text-muted">From {fmt(t.date)}</p>
                    <p className="whitespace-pre-wrap">{t.text}</p>
                  </div>
                ))}
                <label htmlFor="then-now" className="mt-3 block text-sm font-semibold">
                  A reply from today
                </label>
                <textarea id="then-now" rows={3} className={`${inputClass} mt-1`} value={reply} onChange={(ev) => setReply(ev.target.value)} placeholder="What would you tell her now?" />
                <Button
                  variant="soft"
                  className="mt-2"
                  disabled={!reply.trim()}
                  onClick={() => {
                    const cur = useStore.getState().collections.archiveEntry?.[x.id];
                    useStore.getState().update('archiveEntry', x.id, { thenNow: [...(cur?.thenNow || []), { date: today, at: new Date().toISOString(), text: reply.trim() }] });
                    setReply('');
                  }}
                >
                  Keep my reply
                </Button>
              </section>
            )}
          </article>
          <div className="mt-6 flex justify-between gap-2">
            <Button variant="soft" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              <Icon name="ChevronLeft" size={16} /> Previous
            </Button>
            <Button variant="soft" disabled={index >= list.length - 1} onClick={() => setIndex(index + 1)}>
              Next <Icon name="ChevronRight" size={16} />
            </Button>
          </div>
        </div>
      </div>
    </Portal>
  );
}

const reflectionFields = (tags) => [
  { key: 'title', label: 'Title (optional)', wide: true },
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'kind', label: 'Kind', type: 'select', options: [{ value: 'reflection', label: 'Reflection' }, { value: 'rambling', label: 'Rambling (essay or opinion)' }, { value: 'checkin', label: '1-tap check-in' }] },
  { key: 'body', label: 'Writing', type: 'richtext' },
  { key: 'tags', label: 'Tags', type: 'tagInput', suggestions: tags },
  { key: 'processLater', label: 'Pin to Process Later', type: 'checkbox' },
];

/**
 * All my writing: journal archive entries, reflections, ramblings, letters, Faith reflections and
 * Notes from past me in one timeline, with type, tag, year and month filters, search and reading mode.
 * Private Journal entries join (marked with a lock) only while it is open and she chooses to include them.
 */
export default function Archive() {
  const { collections, today, settings } = useMind();
  const unlocked = useVault((v) => v.status === 'unlocked');
  const vaultEntries = useVault((v) => v.entries);
  const [includePrivate, setIncludePrivate] = useState(readInclude);
  const all = useMemo(() => allWriting(collections, today, unlocked && includePrivate ? vaultEntries : null), [collections, today, unlocked, includePrivate, vaultEntries]);
  const privateCount = Object.values(collections.vault || {}).filter((r) => !r.deletedAt).length;
  const years = useMemo(() => [...new Set(all.map((x) => x.date.slice(0, 4)).filter(Boolean))].sort().reverse(), [all]);
  const tags = useMemo(() => allTags(all), [all]);
  const counts = useMemo(() => writingCounts(all), [all]);
  const [types, setTypes] = useState([]);
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');
  const [chosenTags, setChosenTags] = useState([]);
  const [tagMode, setTagMode] = useState('any');
  const [q, setQ] = useState('');
  const [oldestFirst, setOldestFirst] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [reading, setReading] = useState(null);
  const [editing, setEditing] = useState(null);
  const list = useMemo(() => {
    const filtered = searchWriting(filterByTags(filterWriting(all, { types, year, month }), chosenTags, tagMode), q);
    return q.trim() || !oldestFirst ? filtered : [...filtered].reverse();
  }, [all, types, year, month, chosenTags, tagMode, q, oldestFirst]);
  const memories = useMemo(() => onThisDay(collections, today).filter((m) => m.collection === 'archiveEntry' || m.collection === 'reflection' || m.collection === 'letter'), [collections, today]);
  const themes = settings.archiveThemes || ARCHIVE_THEMES;
  const archiveFields = [
    { key: 'date', label: 'Date', type: 'date' },
    ...(editing?.dateGuessed ? [{ key: 'dateGuessed', label: 'This date is a guess (untick once it is right)', type: 'checkbox' }] : []),
    { key: 'time', label: 'Time (optional)' },
    { key: 'title', label: 'Title (optional)', wide: true },
    { key: 'body', label: 'Entry', type: 'richtext' },
    { key: 'source', label: 'Source', type: 'select', options: ['', ...ARCHIVE_SOURCES] },
    { key: 'era', label: 'Era', placeholder: 'e.g. a place, a year of study' },
    { key: 'mood', label: 'Mood (optional)', type: 'select', options: ['', '1', '2', '3', '4', '5'] },
    { key: 'themes', label: 'Themes', type: 'tags', options: [...new Set([...themes, ...(editing?.themes || [])])] },
    { key: 'images', label: 'Pictures', type: 'images' },
    { key: 'processLater', label: 'Pin to Process Later', type: 'checkbox' },
  ];
  const reset = () => setShown(PAGE);
  const toggleType = (t) => (setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t]), reset());
  const openEdit = (x) => {
    const rec = collections[x.collection]?.[x.id];
    if (!rec) return;
    if (x.collection === 'archiveEntry') setEditing({ ...rec, collection: 'archiveEntry', themes: rec.themes || [], images: rec.images || [], mood: rec.mood ? String(rec.mood) : '' });
    else setEditing({ ...rec, collection: 'reflection', tags: rec.tags || [] });
  };
  const visibleTypes = WRITING_TYPES.filter((t) => t.id !== 'private' || (unlocked && includePrivate));
  const sel = (label, value, set, options) => (
    <label className="flex min-w-32 flex-1 flex-col gap-1 text-xs font-semibold">
      {label}
      <select className={`${inputClass} text-sm`} value={value} onChange={(e) => (set(e.target.value), reset())}>
        <option value="">All</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
  const groups = byYear(list.slice(0, shown).filter((x) => x.date));
  const undated = list.slice(0, shown).filter((x) => !x.date);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {memories.length > 0 && (
        <Card>
          <SectionTitle icon="CalendarHeart" sub="The same day, in other years.">
            On this day
          </SectionTitle>
          <ul className="flex flex-col gap-2">
            {memories.slice(0, 5).map((m) => {
              const at = list.findIndex((x) => x.id === m.id);
              return (
                <li key={m.id}>
                  <button type="button" onClick={() => at >= 0 && setReading(at)} className="flex min-h-11 w-full flex-col items-start rounded-2xl bg-surface-2 p-3 text-left hover:bg-line">
                    <span className="text-xs text-muted">{m.date.slice(0, 4)}</span>
                    <span className="line-clamp-2">{m.text}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      <ProcessLater onOpen={openEdit} />
      <Card>
        <SectionTitle
          icon="Library"
          sub={`Everything you've written, in one place: ${all.length} ${all.length === 1 ? 'piece' : 'pieces'}${years.length ? `, ${years.at(-1)} to ${years[0]}` : ''}. Each keeps its date, time and tags.`}
          action={
            <Button variant="soft" onClick={() => setEditing({ new: true, collection: 'archiveEntry', date: today, time: '', title: '', body: '', rich: '', source: 'Anchored', era: '', mood: '', themes: [], images: [], private: false, thenNow: [] })}>
              <Icon name="Plus" size={16} /> Entry
            </Button>
          }
        >
          All my writing
        </SectionTitle>
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl bg-surface-2 p-3 text-sm">
          <Icon name={unlocked ? 'LockOpen' : 'Lock'} size={16} className="text-accent" />
          {unlocked ? (
            <>
              <span className="flex-1">Your Private Journal is open{privateCount ? ` (${privateCount} ${privateCount === 1 ? 'entry' : 'entries'})` : ''}.</span>
              <button
                type="button"
                aria-pressed={includePrivate}
                onClick={() => {
                  const next = !includePrivate;
                  setIncludePrivate(next);
                  try {
                    localStorage.setItem(INCLUDE_KEY, next ? '1' : '0');
                  } catch {
                    /* not remembered, that's all */
                  }
                }}
                className={chip(includePrivate)}
              >
                {includePrivate ? 'Private writing included' : 'Include private writing'}
              </button>
            </>
          ) : (
            <span className="flex-1">
              {privateCount ? `${privateCount} private ${privateCount === 1 ? 'entry stays' : 'entries stay'} locked away. ` : 'Private writing stays locked away. '}
              <Link to="/private" className="inline-flex min-h-11 items-center underline underline-offset-4">
                Unlock the Private Journal
              </Link>{' '}
              to see them here too, marked with a lock.
            </span>
          )}
        </div>
        <label htmlFor="archive-search" className="sr-only">
          Search all my writing
        </label>
        <div className="mb-3 flex items-center gap-2">
          <Icon name="Search" size={18} className="text-muted" />
          <input id="archive-search" type="search" className={`${inputClass} min-w-0 flex-1`} placeholder="Search words, even half-remembered ones" value={q} onChange={(e) => (setQ(e.target.value), reset())} />
        </div>
        <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Kinds of writing">
          <button type="button" aria-pressed={!types.length} onClick={() => (setTypes([]), reset())} className={`${chip(!types.length)} text-sm`}>
            Everything
          </button>
          {visibleTypes.map((t) => (
            <button key={t.id} type="button" aria-pressed={types.includes(t.id)} onClick={() => toggleType(t.id)} className={`${chip(types.includes(t.id))} text-sm`}>
              {t.id === 'private' && <Icon name="Lock" size={12} className="mr-1 inline" />}
              {t.label} <span className="font-normal">{counts[t.id] || 0}</span>
            </button>
          ))}
        </div>
        <div className="mb-3 flex flex-wrap items-end gap-2">
          {sel('Year', year, setYear, years.map((y) => [y, y]))}
          {sel('Month', month, setMonth, Array.from({ length: 12 }, (_, i) => [String(i + 1).padStart(2, '0'), format(new Date(2024, i, 1), 'MMMM')]))}
          <div className="flex min-w-40 flex-1 flex-col gap-1 text-xs font-semibold">
            Tags
            <TagFilter tags={tags} selected={chosenTags} onChange={(t) => (setChosenTags(t), reset())} mode={tagMode} onMode={setTagMode} />
          </div>
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button type="button" aria-pressed={oldestFirst} onClick={() => setOldestFirst(!oldestFirst)} className={`${chip(oldestFirst)} text-sm`}>
            Oldest first
          </button>
          {list.length > 0 && (
            <Button variant="ghost" onClick={() => setReading(0)}>
              <Icon name="BookOpen" size={16} /> Reading mode
            </Button>
          )}
          <span className="text-sm text-muted">{list.length} shown</span>
        </div>
        {!all.length && <p className="text-sm text-muted">Nothing here yet. Want to write one small thing? Or bring in your old journals below.</p>}
        {all.length > 0 && !list.length && <p className="text-sm text-muted">Nothing matches. Try fewer words or another filter.</p>}
        {groups.map((g) => (
          <section key={g.year} className="mb-4">
            <h3 className="sticky top-0 z-[1] mb-2 bg-surface py-1 font-heading text-2xl">{g.year}</h3>
            <ul className="flex flex-col gap-2">
              {g.entries.map((x) => (
                <WritingRow key={x.key} x={x} onOpen={() => setReading(list.indexOf(x))} />
              ))}
            </ul>
          </section>
        ))}
        {undated.length > 0 && (
          <ul className="flex flex-col gap-2">
            {undated.map((x) => (
              <WritingRow key={x.key} x={x} onOpen={() => setReading(list.indexOf(x))} />
            ))}
          </ul>
        )}
        {list.length > shown && (
          <Button variant="soft" onClick={() => setShown(shown + PAGE)}>
            Show more
          </Button>
        )}
      </Card>
      <ImportLink />
      <Themes />
      {reading != null && <Reader list={list} index={reading} setIndex={setReading} onEdit={(x) => (setReading(null), openEdit(x))} />}
      {editing?.collection === 'archiveEntry' && (
        <EditSheet collection="archiveEntry" editing={editing} onClose={() => setEditing(null)} fields={archiveFields} title={editing?.new ? 'Add an entry' : 'Edit entry'} removeLabel="Entry removed" />
      )}
      {editing?.collection === 'reflection' && <EditSheet collection="reflection" editing={editing} onClose={() => setEditing(null)} fields={reflectionFields(tags)} title="Edit" removeLabel="Removed" />}
    </div>
  );
}

/** Pieces pinned to finish later, and quick stubs ("Unpack X when I have energy"). Folded by default. */
function ProcessLater({ onOpen }) {
  const { collections, today } = useMind();
  const list = useMemo(() => processLaterList(collections), [collections]);
  const [stub, setStub] = useState('');
  return (
    <Fold name="writing-process-later" title="Process Later" icon="Pin" defaultOpen={false} summary={list.length ? `${list.length} waiting, whenever you have the energy` : 'Nothing waiting. Pin a piece, or jot a stub.'}>
      {list.length > 0 && (
        <ul className="mb-3 flex flex-col gap-2">
          {list.map((x) => (
            <li key={`${x.collection}:${x.id}`} className="flex items-center gap-2 rounded-2xl bg-surface-2 p-3">
              <button type="button" onClick={() => onOpen(x)} className="min-h-11 min-w-0 flex-1 text-left">
                <span className="block text-xs text-muted">{x.date ? fmt(x.date) : ''}</span>
                <span className="block truncate">{x.title || x.body || 'Untitled'}</span>
              </button>
              <Button variant="quiet" onClick={() => useStore.getState().update(x.collection, x.id, { processLater: false })}>
                Done
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const t = stub.trim();
          if (!t) return;
          useStore.getState().add('reflection', { date: today, kind: 'reflection', prompt: '', title: t, body: '', tags: [], processLater: true, maybePublish: false });
          setStub('');
        }}
      >
        <label htmlFor="process-stub" className="sr-only">
          A quick stub
        </label>
        <input id="process-stub" className={`${inputClass} min-w-0 flex-1`} placeholder="e.g. Unpack the talk with Ammu when I have energy" value={stub} onChange={(e) => setStub(e.target.value)} />
        <Button type="submit" variant="soft">
          Pin it
        </Button>
      </form>
    </Fold>
  );
}

function WritingRow({ x, onOpen }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex min-h-11 w-full flex-col items-start gap-0.5 rounded-2xl bg-surface-2 p-3 text-left hover:bg-line">
        <span className="flex flex-wrap items-center gap-1 text-xs text-muted">
          {x.private && <Icon name="Lock" size={12} className="text-accent" aria-label="Private" />}
          {metaLine(x)}
        </span>
        <Pills x={x} />
        {x.title && <span className="font-heading text-lg">{x.title}</span>}
        {x.sealed ? <span className="text-sm italic text-muted">Sealed until {fmt(x.openOn)}</span> : <span className="line-clamp-2 text-sm">{x.body}</span>}
        {(x.tags || []).length > 0 && <span className="text-xs text-muted">{x.tags.join(' · ')}</span>}
      </button>
    </li>
  );
}
