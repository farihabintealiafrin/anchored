import { useMemo, useState } from 'react';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Pill from '../../components/ui/Pill.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { useNewsFeed } from '../../lib/newsFeed.js';
import { NEWS_SOURCES, NEWS_REGIONS, LENSES, WIDER_LENSES, STOIC_SOURCE, sourceById } from '../../data/newsSources.js';
import { dailyMix, stoicPick, filterNews, lensesUnset, savedNews, savedByUrl, freshnessLabel, mixShape, lensOf } from '../../store/selectors/news.js';
import { useMind, SectionTitle, Out, IconButton, chip } from './shared.jsx';

const LENS_LABEL = Object.fromEntries(LENSES.map((l) => [l.id, l.short]));

function when(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
}

function saveStory(item) {
  const s = sourceById(item.source);
  useStore.getState().add('newsSaved', {
    title: item.title,
    url: item.url,
    source: item.source,
    sourceName: s?.name || item.source,
    summary: item.summary || '',
    published: item.published || null,
    status: 'later',
  });
}

function SaveButton({ item, saved }) {
  if (saved) {
    return (
      <span className="inline-flex min-h-11 items-center gap-1 text-sm text-muted">
        <Icon name="Check" size={14} /> Saved
      </span>
    );
  }
  return (
    <Button variant="soft" className="!bg-surface !px-4 text-sm" onClick={() => saveStory(item)}>
      <Icon name="Bookmark" size={16} /> Read later
    </Button>
  );
}

function Story({ item, saved, showLens = false }) {
  const s = sourceById(item.source);
  return (
    <li className="flex flex-col gap-1 rounded-2xl bg-surface-2 p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        {showLens && <Pill className="!bg-surface">{LENS_LABEL[item.slot] || 'Neutral ground'}</Pill>}
        <span className="font-semibold uppercase tracking-widest">{s?.name}</span>
        {item.published && <span>{when(item.published)}</span>}
      </div>
      <a href={item.url} target="_blank" rel="noopener noreferrer" className="font-heading text-lg leading-snug underline-offset-4 hover:underline">
        {item.title}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      {item.summary && <p className="text-sm text-muted">{item.summary}</p>}
      {showLens && item.slot !== item.lens && (
        <p className="text-xs text-muted">Nothing fresh from that lens today, so this one comes from {LENS_LABEL[item.lens]?.toLowerCase()}.</p>
      )}
      {s?.paywall && <p className="text-xs text-muted">Headline only. The full story may need a subscription to {s.name}.</p>}
      {item.url?.startsWith('https://news.google.com/') && <p className="text-xs text-muted">Found through Google News, which links on to {s.name}.</p>}
      <div className="flex flex-wrap items-center gap-2">
        <SaveButton item={item} saved={saved} />
      </div>
    </li>
  );
}

function Lenses({ settings }) {
  const news = settings.news || {};
  const save = (patch) => useStore.getState().setSingleton('settings', { news: { ...news, ...patch } });
  const shape = mixShape(news.perDay);
  return (
    <details className="rounded-2xl bg-surface-2 p-4" open={lensesUnset(settings) || undefined}>
      <summary className="min-h-11 cursor-pointer py-2 font-semibold">Your lenses</summary>
      <p className="mt-2 text-sm text-muted">
        How does each source feel to you? Most of the day's stories come from your usual lens, one from neutral ground and one from another view, so
        the feed never closes into a bubble. Only you see these labels. Unsure? The AllSides chart below is one place to start.
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {NEWS_SOURCES.map((src) => (
          <Field key={src.id} label={src.name}>
            {(id) => (
              <select id={id} className={inputClass} value={lensOf(settings, src.id)} onChange={(e) => save({ lens: { ...(news.lens || {}), [src.id]: e.target.value } })}>
                {LENSES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        ))}
        <Field label="Stories a day" hint={`${shape.aligned} from your usual lens, ${shape.neutral} neutral, ${shape.challenging} from another view.`}>
          {(id) => (
            <select id={id} className={inputClass} value={shape.size} onChange={(e) => save({ perDay: Number(e.target.value) })}>
              {[3, 5, 7, 10].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
    </details>
  );
}

function Saved({ collections }) {
  const { later, read } = useMemo(() => savedNews(collections), [collections]);
  const s = useStore.getState;
  const [showRead, setShowRead] = useState(false);
  return (
    <Card>
      <SectionTitle icon="Bookmark" sub="Stories you saved. They stay until you're ready.">
        Read later
      </SectionTitle>
      {later.length ? (
        <ul className="flex flex-col gap-2">
          {later.map((r) => (
            <li key={r.id} className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs uppercase tracking-widest text-muted">{r.sourceName}</p>
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline-offset-4 hover:underline">
                  {r.title}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
              <IconButton icon="Check" label={`Mark "${r.title}" as read`} onClick={() => s().update('newsSaved', r.id, { status: 'read', readOn: new Date().toISOString() })} />
              <IconButton icon="X" label={`Remove "${r.title}"`} onClick={() => s().remove('newsSaved', r.id, { label: 'Story removed' })} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">Nothing saved yet. Tap “Read later” on any story and it waits here.</p>
      )}
      {read.length > 0 && (
        <div className="mt-3">
          <Button variant="quiet" onClick={() => setShowRead((v) => !v)}>
            {showRead ? 'Hide' : 'Show'} what you've read ({read.length})
          </Button>
          {showRead && (
            <ul className="mt-2 flex flex-col gap-1">
              {read.slice(0, 40).map((r) => (
                <li key={r.id} className="flex items-center gap-2 text-sm text-muted">
                  <span className="min-w-0 flex-1 truncate">
                    {r.sourceName} · {r.title}
                  </span>
                  <IconButton icon="Undo2" label={`Move "${r.title}" back to read later`} onClick={() => s().update('newsSaved', r.id, { status: 'later', readOn: null })} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}

export default function News() {
  const { collections, today, settings } = useMind();
  const { feed, status, refresh } = useNewsFeed();
  const [region, setRegion] = useState('all');
  const [source, setSource] = useState('all');
  const [more, setMore] = useState(10);
  const saved = useMemo(() => savedByUrl(collections), [collections]);
  const mix = useMemo(() => dailyMix(feed, settings, today), [feed, settings, today]);
  const stoic = useMemo(() => stoicPick(feed), [feed]);
  const list = useMemo(() => filterNews(feed, settings, { region, source }), [feed, settings, region, source]);
  const quiet = (feed?.sources || []).filter((x) => !x.ok).map((x) => sourceById(x.id)?.name).filter(Boolean);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <SectionTitle
          icon="Newspaper"
          sub={`A balanced handful for ${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}. Headlines link to the papers in a new tab.`}
          action={
            <Button variant="soft" onClick={refresh} aria-label="Check for newer headlines">
              <Icon name="RotateCcw" size={16} /> Refresh
            </Button>
          }
        >
          Today's stories
        </SectionTitle>
        {feed?.fetchedAt && <p className="mb-3 text-xs text-muted">{freshnessLabel(feed.fetchedAt)}. New headlines are gathered every few hours.</p>}
        {status === 'loading' && <p className="text-muted">Gathering the headlines…</p>}
        {status === 'missing' && (
          <EmptyState title="The headlines aren't here yet." body="They're gathered a few times a day once the site is published. If you're offline, they'll come back when you're connected." />
        )}
        {status === 'ready' && lensesUnset(settings) && (
          <p className="mb-3 rounded-2xl bg-surface-2 p-3 text-sm">
            Every source counts as neutral ground for now. Open “Your lenses” below and tell me which feel like yours and which see the world differently, and the mix will
            balance itself.
          </p>
        )}
        {status === 'ready' &&
          (mix.length ? (
            <ul className="flex flex-col gap-2">
              {mix.map((item) => (
                <Story key={item.url} item={item} saved={saved.has(item.url)} showLens />
              ))}
            </ul>
          ) : (
            <p className="text-muted">No stories to show just now. Rest is part of the rhythm, too.</p>
          ))}
        {quiet.length > 0 && <p className="mt-3 text-xs text-muted">Quiet this time: {quiet.join(', ')}. They'll be tried again on the next round.</p>}
        <div className="mt-4">
          <Lenses settings={settings} />
        </div>
      </Card>

      <Card>
        <SectionTitle icon="Sunrise" sub="One piece of Stoic thought, separate from the news.">
          Daily Stoic
        </SectionTitle>
        {stoic ? (
          <div className="flex flex-col gap-1 rounded-2xl bg-surface-2 p-4">
            <a href={stoic.url} target="_blank" rel="noopener noreferrer" className="font-heading text-xl underline-offset-4 hover:underline">
              {stoic.title}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            {stoic.summary && <p className="text-sm text-muted">{stoic.summary}</p>}
            <div>
              <SaveButton item={stoic} saved={saved.has(stoic.url)} />
            </div>
          </div>
        ) : (
          <p className="text-muted">
            Nothing from Daily Stoic just now. <Out href={STOIC_SOURCE.home}>Visit Daily Stoic</Out>
          </p>
        )}
      </Card>

      <Saved collections={collections} />

      <Card>
        <SectionTitle icon="Globe" sub="Every headline, newest first.">
          All headlines
        </SectionTitle>
        <div className="mb-3 flex flex-wrap items-end gap-2">
          <div className="-mx-1 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Region">
            {[{ id: 'all', label: 'All' }, ...NEWS_REGIONS].map((r) => (
              <button key={r.id} type="button" className={chip(region === r.id)} aria-pressed={region === r.id} onClick={() => setRegion(r.id)}>
                {r.label}
              </button>
            ))}
          </div>
          <div className="min-w-[12rem]">
            <Field label="Source">
              {(id) => (
                <select id={id} className={inputClass} value={source} onChange={(e) => setSource(e.target.value)}>
                  <option value="all">All sources</option>
                  {NEWS_SOURCES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </div>
        </div>
        {list.length ? (
          <>
            <ul className="flex flex-col gap-2">
              {list.slice(0, more).map((item) => (
                <Story key={item.url} item={item} saved={saved.has(item.url)} />
              ))}
            </ul>
            {list.length > more && (
              <Button variant="soft" className="mt-3" onClick={() => setMore((m) => m + 10)}>
                Show more
              </Button>
            )}
          </>
        ) : (
          <p className="text-muted">Nothing here for that choice right now.</p>
        )}
      </Card>

      <Card>
        <SectionTitle icon="Scale" sub="Separate sites built to show one story from several sides. They open in a new tab.">
          Wider lenses
        </SectionTitle>
        <ul className="flex flex-col gap-2">
          {WIDER_LENSES.map((w) => (
            <li key={w.href} className="rounded-2xl bg-surface-2 p-3">
              <Out href={w.href}>{w.name}</Out>
              <p className="text-sm text-muted">{w.note}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">The papers' own sites: {NEWS_SOURCES.map((s) => s.name).join(', ')}. Each headline above links straight to its story.</p>
      </Card>
    </div>
  );
}
