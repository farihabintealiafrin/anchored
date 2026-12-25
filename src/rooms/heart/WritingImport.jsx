import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { useVault } from '../../store/vault.js';
import { ARCHIVE_SOURCES, LETTER_STATUSES } from '../../data/seed/heart.js';
import { piecesFromFile, piecesFromText, piecesToEntries } from '../../lib/writingImport.js';
import { importEntries } from './Archive.jsx';
import { useMind, useLive, SectionTitle } from '../mind/shared.jsx';

const PAGE = 25;

// What to export from each place, in plain steps. Checked December 2026; menus move now and then.
export const EXPORT_GUIDE = [
  {
    source: 'Google Docs',
    steps: ['Open the document.', 'File → Download → Microsoft Word (.docx).', 'Choose that .docx file here. For many documents at once: Google Takeout (takeout.google.com) → only "Drive" → export, unzip, and choose the .docx files.'],
  },
  {
    source: 'Word',
    steps: ['Choose the .docx files here directly, several at once if you like.', 'Older .doc files: open them in Word and "Save as" .docx first.'],
  },
  {
    source: 'Google Keep',
    steps: ['Go to takeout.google.com and press "Deselect all".', 'Tick only "Keep", then "Next step" → "Create export".', 'Download and unzip the file. Inside Takeout/Keep, choose all the .json files here (each is one note). Trashed notes are skipped; labels become themes.'],
  },
  {
    source: 'Penzu',
    steps: ['Penzu only exports to PDF, and only on Penzu Pro.', 'The simplest way: open an entry, select all its text, copy, and paste it below. Put the date at the top (like 2023-08-22) and several entries can go in one paste.', 'With a PDF export: open the PDF, copy the text and paste it here, or ask Claude to turn it into the import format below.'],
  },
  {
    source: 'Dabble Me',
    steps: ['Sign in on the Dabble Me website and look for Export in your account settings (it may be a paid feature).', 'If you get a text file with dates on their own lines, choose it here: each date starts a new entry.', 'If you get a JSON file, choose it here too; entries with a date and text come in.'],
  },
];

const TYPES = [
  ['journal', 'Journal entry'],
  ['letter', 'Letter to someone'],
];

function PieceCard({ p, onChange }) {
  const [open, setOpen] = useState(false);
  const id = p.key;
  return (
    <li className={`flex flex-col gap-2 rounded-2xl bg-surface-2 p-3 ${p.include === false ? 'border border-dashed border-line' : ''}`}>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
          <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={p.include !== false} onChange={(e) => onChange({ include: e.target.checked })} />
          Bring this in
        </label>
        <span className="ml-auto text-xs text-muted">{p.body.split(/\s+/).filter(Boolean).length} words</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <label htmlFor={`${id}-t`} className="flex flex-col gap-1 text-xs font-semibold">
          Title
          <input id={`${id}-t`} className={`${inputClass} text-sm`} value={p.title} onChange={(e) => onChange({ title: e.target.value })} />
        </label>
        <label htmlFor={`${id}-d`} className="flex flex-col gap-1 text-xs font-semibold">
          Written on
          <input id={`${id}-d`} type="date" className={`${inputClass} text-sm`} value={p.date} onChange={(e) => onChange({ date: e.target.value, dateGuessed: false, dateHow: '' })} />
          {p.dateGuessed && (
            <span className="flex items-center gap-1 font-normal text-muted">
              <Icon name="CalendarClock" size={14} /> Date guessed{p.dateHow ? ` from ${p.dateHow}` : ''}. It may not be exact; change it if you remember.
            </span>
          )}
        </label>
        <label htmlFor={`${id}-k`} className="flex flex-col gap-1 text-xs font-semibold">
          What is it?
          <select id={`${id}-k`} className={`${inputClass} text-sm`} value={p.type} onChange={(e) => onChange({ type: e.target.value })}>
            {TYPES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={`${id}-s`} className="flex flex-col gap-1 text-xs font-semibold">
          From
          <select id={`${id}-s`} className={`${inputClass} text-sm`} value={p.source} onChange={(e) => onChange({ source: e.target.value })}>
            {['', ...ARCHIVE_SOURCES].map((x) => (
              <option key={x} value={x}>
                {x || '—'}
              </option>
            ))}
          </select>
        </label>
        {p.type === 'letter' && (
          <>
            <label htmlFor={`${id}-to`} className="flex flex-col gap-1 text-xs font-semibold">
              For (names, separated by commas)
              <input id={`${id}-to`} list="import-people" className={`${inputClass} text-sm`} placeholder="e.g. Ammu, Rafi" value={p.toText ?? (p.to || []).join(', ')} onChange={(e) => onChange({ toText: e.target.value, to: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} />
            </label>
            <label className="flex min-h-11 items-center gap-2 self-end text-sm">
              <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!p.toSelf} onChange={(e) => onChange({ toSelf: e.target.checked })} />
              Also a letter to myself
            </label>
          </>
        )}
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!p.private} onChange={(e) => onChange({ private: e.target.checked })} />
        Private (goes into the Private Journal, encrypted)
      </label>
      <p className={`whitespace-pre-wrap text-sm ${open ? '' : 'line-clamp-3'}`}>{p.body}</p>
      <button type="button" className="min-h-11 self-start text-xs underline underline-offset-4" onClick={() => setOpen(!open)}>
        {open ? 'Show less' : 'Read it all'}
      </button>
    </li>
  );
}

/** Bring writing from other apps into one place: journals to the archive, letters to Letters. */
export default function WritingImport() {
  const { collections, settings, today } = useMind();
  const people = useLive(collections, 'person');
  const vaultOpen = useVault((v) => v.status === 'unlocked');
  const [pieces, setPieces] = useState([]);
  const [paste, setPaste] = useState('');
  const [split, setSplit] = useState(true);
  const [source, setSource] = useState('');
  const [status, setStatus] = useState('Ready');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState([]);
  const [shown, setShown] = useState(PAGE);
  const opts = { split, source, selfName: settings.name || '', today };

  const addPieces = (list) => setPieces((cur) => [...cur, ...list]);
  const readFiles = async (files) => {
    setBusy(true);
    const errs = [];
    for (const f of [...(files || [])]) {
      try {
        addPieces(await piecesFromFile(f, opts));
      } catch (e) {
        errs.push(e.message || `${f.name} couldn't be read.`);
      }
    }
    setErrors(errs);
    setBusy(false);
  };

  const included = pieces.filter((p) => p.include !== false);
  const counts = useMemo(
    () => ({
      journal: included.filter((p) => p.type !== 'letter' && !p.private).length,
      letters: included.filter((p) => p.type === 'letter' && !p.private).length,
      private: included.filter((p) => p.private).length,
      undated: included.filter((p) => !p.date || p.dateGuessed).length,
    }),
    [included]
  );
  const update = (key, patch) => setPieces((cur) => cur.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  const setAll = (patch) => setPieces((cur) => cur.map((p) => (p.include === false ? p : { ...p, ...patch })));

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card>
        <SectionTitle icon="FileUp" sub="Journals from anywhere go into All my writing. Pieces written for someone go into Letters, with who they were for, and can be for you as well. Everything is read on this device and you check it all before anything is saved.">
          Bring in your writing
        </SectionTitle>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold">From files</p>
            <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-semibold hover:bg-line focus-within:ring-2 focus-within:ring-ring">
              <Icon name="Upload" size={16} /> {busy ? 'Reading…' : 'Choose files'}
              <input
                type="file"
                multiple
                accept=".docx,.txt,.md,.json,.csv,.html,.htm,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown,application/json,text/csv,text/html"
                className="sr-only"
                disabled={busy}
                onChange={(e) => (readFiles(e.target.files), (e.target.value = ''))}
              />
            </label>
            <p className="text-xs text-muted">Word (.docx), Google Keep notes (.json or .html from Takeout), text or Markdown, or an archive file. Several at once is fine.</p>
          </div>
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!paste.trim()) return;
              addPieces(piecesFromText(paste, opts));
              setPaste('');
            }}
          >
            <label htmlFor="paste-writing" className="text-sm font-semibold">
              Or paste it
            </label>
            <textarea id="paste-writing" rows={5} className={inputClass} placeholder={'Paste an entry or a letter. For several journal entries at once, put each date on its own line:\n2023-08-22\nToday I…'} value={paste} onChange={(e) => setPaste(e.target.value)} />
            <Button type="submit" variant="soft" className="self-start" disabled={!paste.trim()}>
              Add to the list
            </Button>
          </form>
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-line pt-3">
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={split} onChange={(e) => setSplit(e.target.checked)} />
            Split on date headings (one long journal file → many entries)
          </label>
          <label htmlFor="import-source" className="flex flex-col gap-1 text-xs font-semibold">
            Where it's from
            <select id="import-source" className={`${inputClass} text-sm`} value={source} onChange={(e) => setSource(e.target.value)}>
              {['', ...ARCHIVE_SOURCES].map((x) => (
                <option key={x} value={x}>
                  {x || 'Let Anchored guess'}
                </option>
              ))}
            </select>
          </label>
        </div>
        {errors.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
      </Card>

      {pieces.length > 0 && (
        <Card>
          <SectionTitle icon="ListChecks" sub="A greeting like “Dear …,” is read as a letter. Change anything before you import.">
            Check before importing
          </SectionTitle>
          <p className="mb-2 text-sm">
            {counts.journal} journal {counts.journal === 1 ? 'entry' : 'entries'}, {counts.letters} {counts.letters === 1 ? 'letter' : 'letters'}
            {counts.private ? `, ${counts.private} private` : ''}.{counts.undated ? ` ${counts.undated} had no clear date, so Anchored made a best guess. They're marked "date guessed" here and after importing, and you can change them any time.` : ''}
          </p>
          {counts.private > 0 && !vaultOpen && (
            <p className="mb-2 text-sm">
              <Link to="/private" className="underline underline-offset-4">
                Unlock the Private Journal
              </Link>{' '}
              first, or private pieces wait for next time.
            </p>
          )}
          <div className="mb-3 flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => setAll({ type: 'journal' })}>
              All journal entries
            </Button>
            <Button variant="ghost" onClick={() => setAll({ type: 'letter' })}>
              All letters
            </Button>
            {source && (
              <Button variant="ghost" onClick={() => setAll({ source })}>
                All from {source}
              </Button>
            )}
            <label htmlFor="import-status" className="flex items-center gap-2 text-sm">
              Letters arrive as
              <select id="import-status" className={`${inputClass} !w-auto text-sm`} value={status} onChange={(e) => setStatus(e.target.value)}>
                {LETTER_STATUSES.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          <datalist id="import-people">
            {people.map((p) => (
              <option key={p.id} value={p.name} />
            ))}
          </datalist>
          <ul className="flex flex-col gap-3">
            {pieces.slice(0, shown).map((p) => (
              <PieceCard key={p.key} p={p} onChange={(patch) => update(p.key, patch)} />
            ))}
          </ul>
          {pieces.length > shown && (
            <Button variant="soft" className="mt-3" onClick={() => setShown(shown + PAGE)}>
              Show more ({pieces.length - shown} left)
            </Button>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              disabled={busy || !included.length}
              onClick={async () => {
                setBusy(true);
                const r = await importEntries(collections, piecesToEntries(pieces, today), { vaultOpen, status });
                setBusy(false);
                setPieces([]);
                setShown(PAGE);
                toast({
                  message: `Brought in ${r.added} journal ${r.added === 1 ? 'entry' : 'entries'} and ${r.letters} ${r.letters === 1 ? 'letter' : 'letters'}${r.privateAdded ? `, plus ${r.privateAdded} into the Private Journal` : ''}.${r.skipped ? ` ${r.skipped} were already here.` : ''}${r.privateSkipped ? ` ${r.privateSkipped} private ones are waiting for the Private Journal.` : ''}`,
                  duration: 9000,
                });
              }}
            >
              Import {included.length}
            </Button>
            <Button variant="ghost" onClick={() => (setPieces([]), setShown(PAGE))}>
              Clear the list
            </Button>
          </div>
        </Card>
      )}

      <Card>
        <SectionTitle icon="Compass" sub="How to get your writing out of each place. Menus change now and then; these were checked in December 2026.">
          Where to export from
        </SectionTitle>
        <div className="flex flex-col gap-2">
          {EXPORT_GUIDE.map((g) => (
            <details key={g.source} className="rounded-2xl bg-surface-2 p-3">
              <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">{g.source}</summary>
              <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
                {g.steps.map((st) => (
                  <li key={st}>{st}</li>
                ))}
              </ol>
            </details>
          ))}
          <details className="rounded-2xl bg-surface-2 p-3">
            <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">The import file format (for Claude or a script)</summary>
            <p className="text-sm">A .json file with a list of pieces. Only date and body are required:</p>
            <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-xl bg-surface p-3 text-xs">{`[
  { "date": "2023-08-22", "title": "Rain", "body": "…", "source": "Penzu", "themes": ["Self-Compassion"], "private": false },
  { "date": "2024-02-14", "type": "letter", "to": ["Ammu"], "toSelf": true, "title": "For Ammu, and for me", "body": "Dear Ammu, …", "source": "Google Docs" }
]`}</pre>
            <p className="mt-2 text-xs text-muted">"type": "letter" puts it in Letters; "to" lists the people (added if they're new); "toSelf": true marks it as yours too. "private": true sends it to the Private Journal, encrypted.</p>
          </details>
        </div>
      </Card>
    </div>
  );
}
