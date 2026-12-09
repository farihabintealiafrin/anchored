// Fetches the public news feeds and writes one small news.json for the News tab.
//
// Runs in GitHub Actions (see .github/workflows/deploy.yml) every few hours, after the
// app is built: `node scripts/fetch-news.mjs dist/news.json`.
// GitHub Pages has no server and most news sites refuse requests from a browser on another
// site, so the headlines are gathered here and published next to the app. Nothing about
// Fariha is sent anywhere: this only reads public feeds.
//
// It never fails the deploy. A source that doesn't answer is listed with `ok: false`
// and the News tab says so gently.
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { ALL_FEED_SOURCES } from '../src/data/newsSources.js';
import { parseFeed } from '../src/lib/rss.js';

const out = process.argv[2] || 'dist/news.json';
const PER_SOURCE = 20;
const MAX_AGE_DAYS = 4;

async function fetchText(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AnchoredNewsReader/1.0; personal RSS reader)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

const cutoff = Date.now() - MAX_AGE_DAYS * 86400000;
// Daily Stoic posts less often than the news, so its older pieces still count.
const isFresh = (source) => (i) => source.id === 'dailystoic' || !i.published || Date.parse(i.published) >= cutoff;

async function readSource(source) {
  for (const feed of source.feeds) {
    try {
      const xml = await fetchText(feed);
      const items = parseFeed(xml, { sourceName: source.name, limit: PER_SOURCE }).filter(isFresh(source));
      if (items.length) return { ok: true, feed, items };
      console.log(`  ${source.name}: ${feed} → nothing recent, trying the next feed`);
    } catch (e) {
      console.log(`  ${source.name}: ${feed} → ${e.message}`);
    }
  }
  return { ok: false, feed: null, items: [] };
}

const sources = [];
const items = [];
for (const source of ALL_FEED_SOURCES) {
  const r = await readSource(source);
  const fresh = r.items;
  console.log(`${r.ok ? '✓' : '·'} ${source.name}: ${fresh.length} items`);
  sources.push({ id: source.id, ok: r.ok, count: fresh.length });
  fresh.forEach((i) => items.push({ ...i, source: source.id }));
}

await mkdir(dirname(out), { recursive: true });
await writeFile(out, JSON.stringify({ fetchedAt: new Date().toISOString(), sources, items }));
console.log(`Wrote ${items.length} headlines to ${out}`);
