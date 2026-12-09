import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { readFileSync } from 'node:fs';
import { useStore } from '../store/index.js';
import { parseFeed, plainText } from '../lib/rss.js';
import { dailyMix, mixShape, newsItems, stoicPick, filterNews, lensesUnset, savedNews, freshnessLabel } from '../store/selectors/news.js';
import { NEWS_SOURCES, ALL_FEED_SOURCES } from '../data/newsSources.js';
import { buildCsp } from '../config/csp.js';
import { resetNewsCache } from '../lib/newsFeed.js';
import Mind from '../rooms/mind/Mind.jsx';

const RSS = `<?xml version="1.0"?><rss><channel><title>Feed</title>
<item><title><![CDATA[Rain eases in Dhaka & beyond]]></title><link>https://example.com/a</link>
<pubDate>Wed, 09 Dec 2026 06:00:00 GMT</pubDate><description><![CDATA[<p>Skies clear <b>by noon</b>.</p>]]></description></item>
<item><title>Markets steady - Reuters</title><link>https://news.google.com/rss/articles/xyz</link><pubDate>Wed, 09 Dec 2026 05:00:00 GMT</pubDate></item>
<item><title>No link here</title></item>
<item><title>Bad link</title><link>javascript:alert(1)</link></item>
</channel></rss>`;

const ATOM = `<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>On &amp; the obstacle</title>
<link rel="alternate" href="https://dailystoic.com/obstacle/"/><updated>2026-12-08T10:00:00Z</updated><summary>The impediment to action advances action.</summary></entry></feed>`;

const NOW = new Date(2026, 11, 9, 12, 0).getTime();

function feedOf() {
  const items = [];
  for (const s of NEWS_SOURCES) {
    for (let i = 0; i < 4; i++) items.push({ source: s.id, title: `${s.name} story ${i}`, url: `https://x.test/${s.id}/${i}`, published: new Date(NOW - (i + 1) * 3600000).toISOString() });
  }
  items.push({ source: 'dailystoic', title: 'Older stoic', url: 'https://dailystoic.com/1', published: '2026-12-01T00:00:00Z' });
  items.push({ source: 'dailystoic', title: 'Newest stoic', url: 'https://dailystoic.com/2', published: '2026-12-08T00:00:00Z' });
  return { fetchedAt: new Date(NOW - 2 * 3600000).toISOString(), sources: NEWS_SOURCES.map((s) => ({ id: s.id, ok: s.id !== 'reuters', count: 4 })), items };
}

const LENS = { news: { lens: { guardian: 'aligned', bbc: 'aligned', aljazeera: 'aligned', wsj: 'challenging', investing: 'off' }, perDay: 5 } };

describe('reading feeds', () => {
  it('reads RSS items, drops ones with no safe link, and tidies text', () => {
    const items = parseFeed(RSS, { sourceName: 'Reuters' });
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ title: 'Rain eases in Dhaka & beyond', url: 'https://example.com/a', summary: 'Skies clear by noon .' });
    expect(items[0].published).toBe('2026-12-09T06:00:00.000Z');
    expect(items[1].title).toBe('Markets steady');
    const [g] = parseFeed('<rss><item><title>Talks resume in Geneva - The Guardian</title><link>https://news.google.com/rss/articles/abc</link></item></rss>');
    expect(g.title).toBe('Talks resume in Geneva');
  });

  it('reads Atom entries', () => {
    const [e] = parseFeed(ATOM);
    expect(e).toMatchObject({ title: 'On & the obstacle', url: 'https://dailystoic.com/obstacle/' });
  });

  it('keeps summaries short', () => {
    expect(plainText('word '.repeat(200), 50).length).toBeLessThanOrEqual(50);
  });

  it('lists every source she named, with a working feed or a search fallback', () => {
    const names = ALL_FEED_SOURCES.map((s) => s.name).join(' | ');
    for (const n of ['Daily Star', 'Financial Express', 'Wall Street Journal', 'Reuters', 'CNN', 'Guardian', 'Al Jazeera', 'BBC', 'Investing.com', 'Daily Stoic']) expect(names).toContain(n);
    for (const s of ALL_FEED_SOURCES) expect(s.feeds.length).toBeGreaterThan(0);
    expect(NEWS_SOURCES.find((s) => s.id === 'wsj').paywall).toBe(true);
  });

  it('needs no new origin in the CSP (headlines are served from the same site)', () => {
    expect(buildCsp('https://abc.supabase.co')).not.toMatch(/bbc|guardian|news\.google|reuters|dailystoic/);
  });

  it('the workflow gathers headlines after the build and never fails the deploy for it', () => {
    const yml = readFileSync('.github/workflows/deploy.yml', 'utf8');
    expect(yml).toMatch(/schedule:/);
    expect(yml).toMatch(/fetch-news\.mjs dist\/news\.json/);
    expect(yml).toMatch(/continue-on-error: true/);
  });
});

describe('the balanced daily mix', () => {
  it('is about 3 : 1 : 1 for five, and scales', () => {
    expect(mixShape(5)).toEqual({ aligned: 3, neutral: 1, challenging: 1, size: 5 });
    expect(mixShape(10)).toEqual({ aligned: 6, neutral: 2, challenging: 2, size: 10 });
  });

  it('takes 3 from her lens, 1 neutral and 1 from another view, from different papers', () => {
    const mix = dailyMix(feedOf(), LENS, '2026-12-09', NOW);
    expect(mix.map((m) => m.slot)).toEqual(['aligned', 'aligned', 'aligned', 'neutral', 'challenging']);
    expect(mix.filter((m) => m.slot === 'aligned').every((m) => ['guardian', 'bbc', 'aljazeera'].includes(m.source))).toBe(true);
    expect(new Set(mix.filter((m) => m.slot === 'aligned').map((m) => m.source)).size).toBe(3);
    expect(mix[4].source).toBe('wsj');
    expect(mix.some((m) => m.source === 'investing')).toBe(false); // hidden
  });

  it('stays the same all day and changes the next day', () => {
    const a = dailyMix(feedOf(), LENS, '2026-12-09', NOW).map((m) => m.url);
    expect(dailyMix(feedOf(), LENS, '2026-12-09', NOW).map((m) => m.url)).toEqual(a);
    expect(dailyMix(feedOf(), LENS, '2026-12-10', NOW).map((m) => m.url)).not.toEqual(a);
  });

  it('fills an empty lens from neutral ground and says so', () => {
    const settings = { news: { lens: { guardian: 'aligned' } } };
    const mix = dailyMix(feedOf(), settings, '2026-12-09', NOW);
    expect(mix).toHaveLength(5);
    const last = mix[4];
    expect(last.slot).toBe('challenging');
    expect(last.lens).toBe('neutral');
  });

  it('treats unlabelled sources as neutral and notices it', () => {
    expect(lensesUnset({})).toBe(true);
    expect(lensesUnset(LENS)).toBe(false);
    expect(dailyMix(feedOf(), {}, '2026-12-09', NOW)).toHaveLength(5);
  });

  it('keeps Daily Stoic in its own slot', () => {
    expect(newsItems(feedOf(), {}).some((i) => i.source === 'dailystoic')).toBe(false);
    expect(stoicPick(feedOf()).title).toBe('Newest stoic');
  });

  it('filters headlines by region and source', () => {
    expect(filterNews(feedOf(), {}, { region: 'bangladesh' }).every((i) => ['dailystar', 'financialexpress'].includes(i.source))).toBe(true);
    expect(filterNews(feedOf(), {}, { source: 'bbc' })).toHaveLength(4);
  });

  it('orders saved stories: read later first, then read', () => {
    const c = { newsSaved: { a: { id: 'a', status: 'later', createdAt: '2' }, b: { id: 'b', status: 'read', readOn: '3' }, c: { id: 'c', status: 'later', createdAt: '1' }, d: { id: 'd', deletedAt: 'x' } } };
    const { later, read } = savedNews(c);
    expect(later.map((r) => r.id)).toEqual(['c', 'a']);
    expect(read.map((r) => r.id)).toEqual(['b']);
  });

  it('says how fresh the headlines are', () => {
    expect(freshnessLabel(new Date(NOW - 3 * 3600000).toISOString(), NOW)).toBe('Gathered about 3 hours ago');
  });
});

describe('News tab', () => {
  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(NOW));
    await useStore.getState().init('news-user');
    useStore.getState().setSingleton('settings', LENS);
    resetNewsCache();
    globalThis.fetch = vi.fn(async () => ({ ok: true, json: async () => feedOf() }));
  });
  afterAll(() => vi.useRealTimers());

  it('shows the mix with lens labels, honest paywall notes, Daily Stoic and saves for later', async () => {
    render(
      <MemoryRouter initialEntries={['/mind/news']}>
        <Routes>
          <Route path="/mind/*" element={<Mind />} />
        </Routes>
      </MemoryRouter>
    );
    expect(await screen.findByText("Today's stories")).toBeTruthy();
    expect((await screen.findAllByText('Your usual lens')).length).toBe(3);
    expect(screen.getAllByText('Another view').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Headline only/).length).toBeGreaterThan(0);
    expect(screen.getByText('Newest stoic')).toBeTruthy();
    expect(screen.getByText(/Quiet this time: Reuters/)).toBeTruthy();
    const links = screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('https://x.test'));
    expect(links.every((a) => a.getAttribute('target') === '_blank' && a.getAttribute('rel').includes('noopener'))).toBe(true);
    await act(async () => fireEvent.click(screen.getAllByRole('button', { name: /Read later/ })[0]));
    const saved = Object.values(useStore.getState().collections.newsSaved);
    expect(saved).toHaveLength(1);
    expect(saved[0].status).toBe('later');
  });
});
