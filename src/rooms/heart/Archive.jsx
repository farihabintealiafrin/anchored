import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
import { parseArchiveFile, entryKey } from '../../lib/archiveImport.js';
import { archiveSorted, archiveFacets, filterArchive, byYear } from '../../store/selectors/heart.js';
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

function Importer() {
  const { collections } = useMind();
  const vaultOpen = useVault((v) => v.status === 'unlocked');
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const read = async (file) => {
    setError('');
    setPreview(null);
    try {
      const { entries, skipped } = parseArchiveFile(await file.text(), file.name);
      const years = entries.map((e) => e.date.slice(0, 4)).sort();
      setPreview({ name: file.name, entries, skipped, private: entries.filter((e) => e.private).length, from: years[0], to: years.at(-1) });
    } catch (e) {
      setError(e.message);
    }
  };
  return (
    <Card>
      <SectionTitle icon="Archive" sub="JSON, CSV or Markdown, read on this device. Nothing is uploaded until you choose Import.">
        Import your journals
      </SectionTitle>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
        <span className="rounded-full bg-surface-2 px-4 py-2">Choose a file</span>
        <input type="file" accept=".json,.csv,.md,.txt,application/json,text/csv,text/markdown,text/plain" className="sr-only" onChange={(e) => e.target.files?.[0] && read(e.target.files[0])} />
        <span className="font-normal text-muted">archive.local.json from the helper script works best.</span>
      </label>
      {error && <p className="mt-2 text-sm">{error}</p>}
      {preview && (
        <div className="mt-3 rounded-2xl bg-surface-2 p-3 text-sm">
          <p>
            <strong>{preview.entries.length}</strong> entries in {preview.name}
            {preview.from ? `, from ${preview.from} to ${preview.to}` : ''}.{preview.skipped ? ` ${preview.skipped} without a date or text will be left out.` : ''}
          </p>
          {preview.private > 0 && (
            <p className="mt-1">
              {preview.private} are marked private.{' '}
              {vaultOpen ? 'They will go into the Private Journal, encrypted.' : (
                <>
                  <Link to="/private" className="underline underline-offset-4">Unlock the Private Journal</Link> first to bring them in encrypted, or they will be skipped for now.
                </>
              )}
            </p>
          )}
          <div className="mt-2 flex gap-2">
            <Button
              disabled={busy || !preview.entries.length}
              onClick={async () => {
                setBusy(true);
                const r = await importEntries(collections, preview.entries, { vaultOpen });
                setBusy(false);
                setPreview(null);
                toast({ message: `Imported ${r.added}${r.privateAdded ? `, and ${r.privateAdded} into the Private Journal` : ''}.${r.skipped ? ` ${r.skipped} were already here.` : ''}${r.privateSkipped ? ` ${r.privateSkipped} private ones are waiting for the Private Journal.` : ''}`, duration: 9000 });
              }}
            >
              Import
            </Button>
            <Button variant="ghost" onClick={() => setPreview(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
      <p className="mt-3 text-xs text-muted">Turning Word, Google Docs or text exports into one file: see "Import your old journals" in the README. The helper runs on your computer and its files are never committed.</p>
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

function Reader({ list, index, setIndex, onEdit }) {
  const { today } = useMind();
  const e = list[index];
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
  if (!e) return null;
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--bg)] text-ink" role="dialog" aria-modal="true" aria-label="Reading mode">
      <div className="mx-auto max-w-2xl px-6 py-8 sm:px-10">
        <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-[color:var(--shell-muted)]">
          <span className="flex-1">
            {index + 1} of {list.length}
          </span>
          <Button variant="ghost" onClick={() => onEdit(e)}>
            <Icon name="Pencil" size={16} /> Edit
          </Button>
          <Button variant="soft" onClick={() => setIndex(null)}>
            Close
          </Button>
        </div>
        <article className="rounded-3xl bg-surface p-6 sm:p-10">
          <p className="text-xs uppercase tracking-widest text-muted">
            {fmt(e.date)}
            {e.dateGuessed ? ' (date guessed)' : ''}
            {e.time ? ` · ${e.time}` : ''}
            {[e.source, e.era].filter(Boolean).length ? ` · ${[e.source, e.era].filter(Boolean).join(' · ')}` : ''}
          </p>
          {e.title && <h2 className="mt-2 font-heading text-3xl">{e.title}</h2>}
          <div className="mt-4 whitespace-pre-wrap font-heading text-xl leading-relaxed">{e.body}</div>
          {(e.images || []).length > 0 && (
            <div className="mt-4">
              <ImageStrip images={e.images} />
            </div>
          )}
          {(e.themes || []).length > 0 && <p className="mt-4 text-sm text-muted">{e.themes.join(' · ')}</p>}
          <section className="mt-8 border-t border-line pt-4" aria-label="Then and now">
            <h3 className="font-heading text-2xl">Then & Now</h3>
            {(e.thenNow || []).map((t) => (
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
                useStore.getState().update('archiveEntry', e.id, { thenNow: [...(e.thenNow || []), { date: today, at: new Date().toISOString(), text: reply.trim() }] });
                setReply('');
              }}
            >
              Keep my reply
            </Button>
          </section>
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
  );
}

export default function Archive() {
  const { collections, today, settings } = useMind();
  const all = useMemo(() => archiveSorted(collections, 'asc'), [collections]);
  const facets = useMemo(() => archiveFacets(all), [all]);
  const [f, setF] = useState({});
  const [q, setQ] = useState('');
  const [newestFirst, setNewestFirst] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [reading, setReading] = useState(null);
  const [editing, setEditing] = useState(null);
  const list = useMemo(() => {
    const filtered = searchArchive(filterArchive(all, f), q);
    return q.trim() ? filtered : newestFirst ? [...filtered].reverse() : filtered;
  }, [all, f, q, newestFirst]);
  const memories = useMemo(() => onThisDay(collections, today).filter((m) => m.collection === 'archiveEntry'), [collections, today]);
  const themes = settings.archiveThemes || ARCHIVE_THEMES;
  const fields = [
    { key: 'date', label: 'Date', type: 'date' },
    ...(editing?.dateGuessed ? [{ key: 'dateGuessed', label: 'This date is a guess (untick once it is right)', type: 'checkbox' }] : []),
    { key: 'time', label: 'Time (optional)' },
    { key: 'title', label: 'Title (optional)', wide: true },
    { key: 'body', label: 'Entry', type: 'textarea', rows: 10 },
    { key: 'source', label: 'Source', type: 'select', options: ['', ...ARCHIVE_SOURCES] },
    { key: 'era', label: 'Era', placeholder: 'e.g. a place, a year of study' },
    { key: 'mood', label: 'Mood (optional)', type: 'select', options: ['', '1', '2', '3', '4', '5'] },
    { key: 'themes', label: 'Themes', type: 'tags', options: [...new Set([...themes, ...(editing?.themes || [])])] },
    { key: 'images', label: 'Pictures', type: 'images' },
  ];
  const sel = (key, label, options) => (
    <label className="flex min-w-32 flex-1 flex-col gap-1 text-xs font-semibold">
      {label}
      <select className={`${inputClass} text-sm`} value={f[key] || ''} onChange={(e) => (setF({ ...f, [key]: e.target.value || undefined }), setShown(PAGE))}>
        <option value="">All</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {memories.length > 0 && (
        <Card>
          <SectionTitle icon="CalendarHeart" sub="The same day, in other years.">
            On this day
          </SectionTitle>
          <ul className="flex flex-col gap-2">
            {memories.slice(0, 5).map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => setReading(list.findIndex((x) => x.id === m.id) >= 0 ? list.findIndex((x) => x.id === m.id) : null)} className="flex min-h-11 w-full flex-col items-start rounded-2xl bg-surface-2 p-3 text-left hover:bg-line">
                  <span className="text-xs text-muted">{m.date.slice(0, 4)}</span>
                  <span className="line-clamp-2">{m.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card>
        <SectionTitle
          icon="Library"
          sub={`${all.length} entries${facets.years.length ? `, ${facets.years[0]} to ${facets.years.at(-1)}` : ''}. Private entries live in the Private Journal and never appear here.`}
          action={
            <Button variant="soft" onClick={() => setEditing({ new: true, date: today, time: '', title: '', body: '', source: 'Anchored', era: '', mood: '', themes: [], images: [], private: false, thenNow: [] })}>
              <Icon name="Plus" size={16} /> Entry
            </Button>
          }
        >
          Journal archive
        </SectionTitle>
        <label htmlFor="archive-search" className="sr-only">
          Search the archive
        </label>
        <div className="mb-3 flex items-center gap-2">
          <Icon name="Search" size={18} className="text-muted" />
          <input id="archive-search" type="search" className={`${inputClass} min-w-0 flex-1`} placeholder="Search words, even half-remembered ones" value={q} onChange={(e) => (setQ(e.target.value), setShown(PAGE))} />
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          {sel('year', 'Year', facets.years)}
          {sel('source', 'Source', facets.sources)}
          {sel('era', 'Era', facets.eras)}
          {sel('theme', 'Theme', facets.themes)}
          {sel('mood', 'Mood', facets.moods)}
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button type="button" aria-pressed={newestFirst} onClick={() => setNewestFirst(!newestFirst)} className={`${chip(newestFirst)} text-sm`}>
            Newest first
          </button>
          {list.length > 0 && (
            <Button variant="ghost" onClick={() => setReading(0)}>
              <Icon name="BookOpen" size={16} /> Reading mode
            </Button>
          )}
          <span className="text-sm text-muted">{list.length} shown</span>
        </div>
        {!all.length && <p className="text-sm text-muted">Nothing here yet. Import your old journals below, or add one entry by hand.</p>}
        {all.length > 0 && !list.length && <p className="text-sm text-muted">Nothing matches. Try fewer words or another filter.</p>}
        {byYear(list.slice(0, shown)).map((g) => (
          <section key={g.year} className="mb-4">
            <h3 className="sticky top-0 z-[1] mb-2 bg-surface py-1 font-heading text-2xl">{g.year}</h3>
            <ul className="flex flex-col gap-2">
              {g.entries.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => setReading(list.indexOf(e))} className="flex min-h-11 w-full flex-col items-start gap-0.5 rounded-2xl bg-surface-2 p-3 text-left hover:bg-line">
                    <span className="text-xs text-muted">
                      {format(parseISO(e.date), 'd MMM')}
                      {e.dateGuessed ? ' · date guessed' : ''}
                      {[e.source, e.era].filter(Boolean).length ? ` · ${[e.source, e.era].filter(Boolean).join(' · ')}` : ''}
                      {(e.thenNow || []).length ? ' · Then & Now' : ''}
                      {(e.images || []).length ? ` · ${e.images.length} picture${e.images.length === 1 ? '' : 's'}` : ''}
                    </span>
                    {e.title && <span className="font-heading text-lg">{e.title}</span>}
                    <span className="line-clamp-2 text-sm">{e.body}</span>
                    {(e.themes || []).length > 0 && <span className="text-xs text-muted">{e.themes.join(' · ')}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {list.length > shown && (
          <Button variant="soft" onClick={() => setShown(shown + PAGE)}>
            Show more
          </Button>
        )}
      </Card>
      <Importer />
      <Themes />
      {reading != null && <Reader list={list} index={reading} setIndex={setReading} onEdit={(e) => setEditing({ ...e, themes: e.themes || [], images: e.images || [], mood: e.mood ? String(e.mood) : '' })} />}
      <EditSheet collection="archiveEntry" editing={editing} onClose={() => setEditing(null)} fields={fields} title={editing?.new ? 'Add an entry' : 'Edit entry'} removeLabel="Entry removed" />
    </div>
  );
}
