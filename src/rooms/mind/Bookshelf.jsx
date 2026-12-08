import { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import RecordForm from '../../components/ui/RecordForm.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { toast } from '../../components/ui/toastStore.js';
import { useFocus } from '../../components/shell/focusStore.js';
import { shrinkImage, COVER } from '../../lib/images.js';
import {
  SHELVES, booksOn, bookProgress, readingPagesPerWeek, genreCounts, finishedThisYear, spineFor, coverUrl,
} from '../../store/selectors/mind.js';
import { useMind, useLive, SectionTitle, chip } from './shared.jsx';

const FEELINGS = ['', 'Moving', 'Useful', 'Fun', 'Slow', 'Life-changing', 'Comforting', 'Hard', 'Meh'];

export const PRIORITIES = [
  { value: 'p1', label: 'Priority 1' },
  { value: 'next', label: 'Next' },
  { value: 'later', label: 'Others' },
];
const priorityOf = (b) => b.priority || 'later';

const NOISY_SUBJECT = /accessible book|protected daisy|in library|lending library|internet archive|open library|popular work|nyt:|large type|textbooks?$|^\d|translations into|readers?$|juvenile literature|new york times/i;

/** Turns one Open Library search result into book details. Pure, so it can be tested. */
export function pickDetails(doc) {
  if (!doc) return null;
  const isbns = (doc.isbn || []).map((x) => String(x).replace(/[^0-9Xx]/g, ''));
  const isbn = isbns.find((x) => x.length === 13 && /^97[89]/.test(x)) || isbns.find((x) => x.length === 10) || '';
  const genre = (doc.subject || []).find((x) => x && x.length <= 32 && !NOISY_SUBJECT.test(x)) || '';
  return {
    title: doc.title || '',
    author: (doc.author_name || []).slice(0, 2).join(', '),
    published: doc.first_publish_year ? String(doc.first_publish_year) : '',
    publisher: (doc.publisher || [])[0] || '',
    pages: doc.number_of_pages_median ? String(doc.number_of_pages_median) : '',
    isbn,
    genre: genre ? genre.replace(/\b\w/g, (c) => c.toUpperCase()) : '',
    coverId: doc.cover_i ? String(doc.cover_i) : '',
  };
}

/** Asks Open Library for a book's details from its title and author, only when she taps "Find details". */
export async function lookupBook(book) {
  const q = new URLSearchParams({ limit: '1', fields: 'title,author_name,first_publish_year,isbn,subject,number_of_pages_median,publisher,cover_i' });
  const isbn = String(book.isbn || '').replace(/[^0-9Xx]/g, '');
  if (isbn) q.set('isbn', isbn);
  else {
    q.set('title', book.title || '');
    if (book.author) q.set('author', book.author);
  }
  const res = await fetch(`https://openlibrary.org/search.json?${q}`, { referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error('Open Library did not answer');
  return pickDetails((await res.json()).docs?.[0]);
}

/** Only fills what is still empty: her own entries always win. */
export function detailsPatch(book, found) {
  const patch = {};
  for (const k of ['author', 'genre', 'isbn', 'pages', 'published', 'publisher']) {
    if (found?.[k] && (book[k] == null || book[k] === '')) patch[k] = found[k];
  }
  if (found?.coverId && !book.cover) patch.cover = { id: found.coverId };
  return patch;
}

/** Asks Open Library for a cover, only when she taps "Find cover". */
export async function findCover(book) {
  const isbn = String(book.isbn || '').replace(/[^0-9Xx]/g, '');
  if (isbn) return { isbn };
  const q = new URLSearchParams({ title: book.title || '', limit: '1', fields: 'cover_i' });
  if (book.author) q.set('author', book.author);
  const res = await fetch(`https://openlibrary.org/search.json?${q}`, { referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error('Open Library did not answer');
  const id = (await res.json()).docs?.[0]?.cover_i;
  return id ? { id: String(id) } : null;
}

function Spine({ book, className = '' }) {
  return (
    <div className={`flex h-full w-full items-center justify-center rounded-lg p-2 text-center ${className}`} style={{ background: spineFor(book.title) }}>
      <span className="line-clamp-4 font-heading text-sm leading-tight text-white">{book.title || 'An economics book of your choice'}</span>
    </div>
  );
}

function Cover({ book }) {
  const [failed, setFailed] = useState(null);
  const url = coverUrl(book);
  if (!url || failed === url) return <Spine book={book} />;
  return <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(url)} className="h-full w-full rounded-lg object-cover" />;
}

function Stars({ value }) {
  if (!value) return null;
  return (
    <span className="flex items-center gap-0.5" aria-label={`${value} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="Star" size={12} className={n <= value ? 'text-accent [&_path]:fill-current' : 'text-line'} />
      ))}
    </span>
  );
}

function BookDetail({ book, shelves, onClose }) {
  const { collections, today } = useMind();
  const [formKey, setFormKey] = useState(0);
  const [looking, setLooking] = useState(false);
  const quotes = useLive(collections, 'bookQuote').filter((q) => q.bookId === book.id);
  const [pages, setPages] = useState('');
  const [quote, setQuote] = useState({ text: '', page: '', kind: 'quote' });
  const [finding, setFinding] = useState(false);
  const running = useFocus((st) => st.running);
  const s = useStore.getState;
  const shelfNames = shelves.map((x) => x.name);

  const fields = [
    { key: 'title', label: 'Title' },
    { key: 'author', label: 'Author' },
    { key: 'genre', label: 'Genre' },
    { key: 'isbn', label: 'ISBN (optional, for the cover)' },
    { key: 'pages', label: 'Pages', type: 'number' },
    { key: 'published', label: 'First published (year)' },
    { key: 'publisher', label: 'Publisher' },
    { key: 'shelf', label: 'Shelf', type: 'select', options: SHELVES.map((x) => ({ value: x.key, label: x.label })) },
    { key: 'priority', label: 'If it is on Want to read', type: 'select', options: PRIORITIES },
    { key: 'progressPages', label: 'Pages read', type: 'number' },
    { key: 'progressPct', label: 'Or progress %', type: 'number' },
    { key: 'startDate', label: 'Started', type: 'date' },
    { key: 'finishDate', label: 'Finished', type: 'date' },
    { key: 'rating', label: 'Stars', type: 'select', options: [{ value: '0', label: 'Not rated' }, ...[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} star${n > 1 ? 's' : ''}` }))] },
    { key: 'feeling', label: 'In one word', type: 'select', options: FEELINGS },
    { key: 'favourite', label: 'Favourite', type: 'checkbox' },
    ...(shelfNames.length ? [{ key: 'shelfNames', label: 'Your shelves', type: 'tags', options: shelfNames }] : []),
  ];

  async function cover() {
    setFinding(true);
    try {
      const c = await findCover(book);
      if (c) s().update('book', book.id, { cover: c });
      else toast({ message: 'No cover found. The spine colour suits it anyway.' });
    } catch {
      toast({ message: "Couldn't reach Open Library just now. The spine colour stays for today." });
    }
    setFinding(false);
  }

  async function details() {
    setLooking(true);
    try {
      const found = await lookupBook(book);
      const patch = detailsPatch(book, found);
      if (Object.keys(patch).length) {
        s().update('book', book.id, patch);
        setFormKey((k) => k + 1);
        const names = { author: 'author', genre: 'genre', isbn: 'ISBN', pages: 'pages', published: 'year', publisher: 'publisher', cover: 'cover' };
        toast({ message: `Filled in: ${Object.keys(patch).map((k) => names[k]).join(', ')}. Check they match your copy.` });
      } else toast({ message: found ? 'Nothing new to fill in. Your details stay as they are.' : 'Open Library has no match for this one. You can type the details in yourself.' });
    } catch {
      toast({ message: "Couldn't reach Open Library just now. Try again later, or type the details in." });
    }
    setLooking(false);
  }

  async function upload(file) {
    if (!file) return;
    try {
      const { data } = await shrinkImage(file, COVER);
      s().update('book', book.id, { cover: { data } });
      toast({ message: 'Your cover is on the shelf.' });
    } catch (e) {
      toast({ message: e.message || "That picture couldn't be used. Try another one." });
    }
  }

  function logPages(e) {
    e.preventDefault();
    const n = Number(pages);
    if (!n) return;
    s().add('readingSession', { bookId: book.id, date: today, pages: n });
    s().update('book', book.id, { progressPages: (Number(book.progressPages) || 0) + n, shelf: book.shelf === 'want' ? 'reading' : book.shelf, startDate: book.startDate || today });
    setPages('');
  }

  return (
    <Modal open onClose={onClose} title={book.title || 'A book'} variant="sheet" wide>
      <div className="mb-4 flex gap-4">
        <div className="h-36 w-24 shrink-0">
          <Cover book={book} />
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <p>{[book.author, book.genre, book.published].filter(Boolean).join(' · ')}</p>
          <p className="text-muted">{bookProgress(book)}% read</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="soft" onClick={cover} disabled={finding || !(book.title || book.isbn)}>
              <Icon name="ImageIcon" size={16} /> {finding ? 'Looking…' : book.cover ? 'Find the cover again' : 'Find cover'}
            </Button>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-surface-2 px-5 py-2 font-semibold hover:bg-line focus-within:ring-2 focus-within:ring-ring">
              <Icon name="Upload" size={16} /> Upload a cover
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ''))} />
            </label>
            {book.cover?.data && (
              <Button variant="quiet" onClick={() => s().update('book', book.id, { cover: null })}>
                Remove my cover
              </Button>
            )}
          </div>
          <Button variant="soft" className="self-start" onClick={details} disabled={looking || !(book.title || book.isbn)}>
            <Icon name="Search" size={16} /> {looking ? 'Looking…' : 'Find details'}
          </Button>
          <p className="text-xs text-muted">Covers and details come from Open Library, only when you ask. Details only fill empty fields. Uploaded covers are shrunk on this device and stay in your account.</p>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <form onSubmit={logPages} className="flex items-end gap-2">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Pages read today
            <input type="number" min={1} inputMode="numeric" className={`${inputClass} w-28`} value={pages} onChange={(e) => setPages(e.target.value)} />
          </label>
          <Button type="submit">Log</Button>
        </form>
        <Button variant="soft" disabled={!!running} onClick={() => (useFocus.getState().start({ minutes: 25, link: { kind: 'book', id: book.id, label: book.title } }), onClose())}>
          <Icon name="Timer" size={16} /> Read for 25 minutes
        </Button>
      </div>
      <RecordForm
        key={formKey}
        fields={fields}
        initial={{ ...book, priority: priorityOf(book), published: book.published || '', publisher: book.publisher || '', rating: String(book.rating || 0), shelfNames: shelves.filter((x) => (book.shelves || []).includes(x.id)).map((x) => x.name) }}
        onCancel={onClose}
        onSave={({ shelfNames: names, ...d }) => {
          s().update('book', book.id, {
            title: d.title, author: d.author, genre: d.genre, isbn: d.isbn, pages: d.pages, published: d.published, publisher: d.publisher, priority: d.priority, shelf: d.shelf, progressPages: Number(d.progressPages) || 0,
            progressPct: d.progressPct, startDate: d.startDate, finishDate: d.shelf === 'finished' && !d.finishDate ? today : d.finishDate,
            rating: Number(d.rating) || 0, feeling: d.feeling, favourite: !!d.favourite, placeholder: d.title ? false : book.placeholder,
            shelves: shelves.filter((x) => (names || []).includes(x.name)).map((x) => x.id),
          });
          onClose();
        }}
        onRemove={() => (s().remove('book', book.id, { label: 'Book removed' }), onClose())}
      />
      <div className="mt-6">
        <h3 className="font-heading text-xl">Quotes & notes</h3>
        <form
          className="mt-2 flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!quote.text.trim()) return;
            s().add('bookQuote', { bookId: book.id, text: quote.text.trim(), page: quote.page, kind: quote.kind });
            setQuote({ text: '', page: '', kind: quote.kind });
          }}
        >
          <div className="flex gap-1" role="group" aria-label="Kind">
            {[['quote', 'Quote'], ['note', 'Note']].map(([k, l]) => (
              <button key={k} type="button" aria-pressed={quote.kind === k} onClick={() => setQuote((q) => ({ ...q, kind: k }))} className={chip(quote.kind === k)}>
                {l}
              </button>
            ))}
          </div>
          <textarea aria-label="Quote or note" rows={2} className={inputClass} value={quote.text} onChange={(e) => setQuote((q) => ({ ...q, text: e.target.value }))} />
          <div className="flex gap-2">
            <input aria-label="Page" placeholder="Page" className={`${inputClass} w-24`} value={quote.page} onChange={(e) => setQuote((q) => ({ ...q, page: e.target.value }))} />
            <Button type="submit">Save</Button>
          </div>
        </form>
        <ul className="mt-3 flex flex-col gap-2">
          {quotes.map((q) => (
            <li key={q.id} className="rounded-2xl bg-surface-2 p-3 text-sm">
              <p className={q.kind === 'quote' ? 'font-heading text-lg' : ''}>{q.kind === 'quote' ? `“${q.text}”` : q.text}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                {q.page && <span>p. {q.page}</span>}
                {q.kind === 'quote' &&
                  (q.calmQuoteId && collections.quote?.[q.calmQuoteId] && !collections.quote[q.calmQuoteId].deletedAt ? (
                    <span className="flex items-center gap-1">
                      <Icon name="Check" size={12} /> In the Sanctuary
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="flex min-h-11 items-center gap-1 font-semibold text-ink underline underline-offset-4"
                      onClick={() => {
                        const c = s().add('quote', { text: q.text, author: book.author || '', topic: book.title || '', favourite: false, order: -Date.now(), fromBook: book.id });
                        s().update('bookQuote', q.id, { calmQuoteId: c.id });
                        toast({ message: 'Added to your Sanctuary quotes.' });
                      }}
                    >
                      <Icon name="Sprout" size={12} /> Add to the Sanctuary
                    </button>
                  ))}
                <button type="button" className="ml-auto min-h-11 px-2" aria-label="Remove" onClick={() => s().remove('bookQuote', q.id, { label: 'Removed' })}>
                  <Icon name="X" size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}

const DONUT = ['var(--accent)', 'var(--accent-2)', 'var(--muted)', 'var(--ring)', 'var(--text)', 'var(--border)'];

function Stats() {
  const { collections, today, settings } = useMind();
  const year = today.slice(0, 4);
  const done = finishedThisYear(collections, year);
  const weeks = useMemo(() => readingPagesPerWeek(collections, today), [collections, today]);
  const genres = useMemo(() => {
    const g = genreCounts(collections);
    return g.length > 6 ? [...g.slice(0, 5), { name: 'Other', value: g.slice(5).reduce((n, x) => n + x.value, 0) }] : g;
  }, [collections]);
  const goal = Number(settings.readingGoal) || 0;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card>
        <SectionTitle icon="Target">{year} reading goal</SectionTitle>
        <p className="text-lg">
          <strong>{done}</strong> {goal ? `of ${goal}` : ''} books finished
        </p>
        {goal > 0 && (
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (done / goal) * 100)}%` }} />
          </div>
        )}
        <label className="mt-3 flex items-center gap-2 text-sm">
          Goal
          <input
            type="number"
            min={0}
            className={`${inputClass} w-24`}
            defaultValue={goal || ''}
            placeholder="—"
            onBlur={(e) => useStore.getState().setSingleton('settings', { readingGoal: Number(e.target.value) || null })}
            aria-label="Books this year"
          />
          books this year
        </label>
      </Card>
      <Card>
        <SectionTitle icon="TrendingUp">Pages per week</SectionTitle>
        <div className="h-40" role="img" aria-label={`Pages per week: ${weeks.map((w) => `${w.label} ${w.pages}`).join(', ')}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeks} margin={{ left: -24, right: 4, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} tickLine={false} interval={1} />
              <YAxis stroke="var(--muted)" fontSize={11} allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'var(--surface-2)' }} formatter={(v) => [`${v} pages`, '']} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' }} />
              <Bar dataKey="pages" fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card>
        <SectionTitle icon="BookMarked">Genres</SectionTitle>
        {genres.length ? (
          <div className="flex items-center gap-3">
            <div className="h-32 w-32 shrink-0" role="img" aria-label={`Genres: ${genres.map((g) => `${g.name} ${g.value}`).join(', ')}`}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={genres} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="100%" stroke="var(--surface)" strokeWidth={2} isAnimationActive={false}>
                    {genres.map((g, i) => (
                      <Cell key={g.name} fill={DONUT[i % DONUT.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="flex flex-col gap-1 text-sm">
              {genres.map((g, i) => (
                <li key={g.name} className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ background: DONUT[i % DONUT.length] }} />
                  {g.name} <span className="text-muted">{g.value}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-sm text-muted">Add a genre to a book to see this.</p>
        )}
      </Card>
    </div>
  );
}

export default function Bookshelf() {
  const { collections, today } = useMind();
  const customShelves = useLive(collections, 'shelf');
  const [shelf, setShelf] = useState(() => (booksOn(collections, 'reading').length ? 'reading' : 'want'));
  const [view, setView] = useState('shelf');
  const [open, setOpen] = useState(null);
  const [newShelf, setNewShelf] = useState('');
  const [priority, setPriority] = useState('');
  const onShelf = useMemo(() => booksOn(collections, shelf), [collections, shelf]);
  const books = shelf === 'want' && priority ? onShelf.filter((b) => priorityOf(b) === priority) : onShelf;
  const all = [...SHELVES, { key: 'favourites', label: 'Favourites' }, ...customShelves.map((x) => ({ key: x.id, label: x.name }))];
  const openBook = open && collections.book?.[open];
  const s = useStore.getState;

  function addBook() {
    const target = SHELVES.some((x) => x.key === shelf) ? shelf : 'want';
    const b = s().add('book', {
      title: '', author: '', genre: '', shelf: target, favourite: shelf === 'favourites', shelves: customShelves.some((x) => x.id === shelf) ? [shelf] : [],
      pages: '', progressPages: 0, rating: 0, feeling: '', isbn: '', priority: shelf === 'want' && priority ? priority : 'later', startDate: target === 'reading' ? today : '', finishDate: '', cover: null, order: Date.now(),
    });
    setOpen(b.id);
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <SectionTitle
          icon="Library"
          action={
            <div className="flex gap-1" role="group" aria-label="View">
              <button type="button" aria-pressed={view === 'shelf'} onClick={() => setView('shelf')} className={chip(view === 'shelf')}>
                Shelf
              </button>
              <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')} className={chip(view === 'list')}>
                List
              </button>
            </div>
          }
        >
          Bookshelf
        </SectionTitle>
        <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Shelves">
          {all.map((x) => (
            <button key={x.key} type="button" aria-pressed={shelf === x.key} onClick={() => setShelf(x.key)} className={chip(shelf === x.key)}>
              {x.label}
            </button>
          ))}
        </div>
        {shelf === 'want' && (
          <label htmlFor="want-priority" className="mb-3 flex max-w-xs flex-col gap-1 text-sm font-semibold">
            Show
            <select id="want-priority" className={inputClass} value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="">All ({onShelf.length})</option>
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label} ({onShelf.filter((b) => priorityOf(b) === p.value).length})
                </option>
              ))}
            </select>
          </label>
        )}
        {!books.length && <p className="mb-3 text-sm text-muted">{onShelf.length ? 'Nothing with this priority yet. Open a book to set its priority.' : 'Nothing on this shelf yet. Want to add one book?'}</p>}
        {view === 'shelf' ? (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {books.map((b) => (
              <li key={b.id}>
                <button type="button" onClick={() => setOpen(b.id)} className="flex w-full flex-col gap-1 text-left" aria-label={`${b.title || 'Untitled book'}${b.author ? ` by ${b.author}` : ''}`}>
                  <span className="block aspect-[2/3] w-full shadow-md">
                    <Cover book={b} />
                  </span>
                  <span className="line-clamp-2 text-xs font-semibold">{b.title || 'Your choice'}</span>
                  {b.shelf === 'reading' && (
                    <span className="h-1 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                      <span className="block h-full bg-accent" style={{ width: `${bookProgress(b)}%` }} />
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="flex flex-col gap-2">
            {books.map((b) => (
              <li key={b.id}>
                <button type="button" onClick={() => setOpen(b.id)} className="flex min-h-11 w-full items-center gap-3 rounded-2xl bg-surface-2 p-2 text-left hover:bg-line">
                  <span className="h-14 w-10 shrink-0">
                    <Cover book={b} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{b.title || 'An economics book of your choice'}</span>
                    <span className="block text-sm text-muted">{[b.author, b.genre, `${bookProgress(b)}%`].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1 text-xs text-muted">
                    <Stars value={b.rating} />
                    {b.feeling}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <Button variant="soft" onClick={addBook}>
            <Icon name="Plus" size={16} /> Add a book
          </Button>
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (newShelf.trim()) {
                const x = s().add('shelf', { name: newShelf.trim() });
                setNewShelf('');
                setShelf(x.id);
              }
            }}
          >
            <input aria-label="New shelf name" placeholder="New shelf" className={`${inputClass} w-40`} value={newShelf} onChange={(e) => setNewShelf(e.target.value)} />
            <Button variant="ghost" type="submit" className="whitespace-nowrap">
              Add shelf
            </Button>
          </form>
        </div>
      </Card>
      <Stats />
      {openBook && <BookDetail book={openBook} shelves={customShelves} onClose={() => setOpen(null)} />}
    </div>
  );
}
