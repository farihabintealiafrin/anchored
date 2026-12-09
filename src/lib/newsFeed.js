// Loads news.json, the headlines gathered every few hours by GitHub Actions and published
// next to the app (same site, so no other server is asked and the CSP stays strict).
import { useEffect, useState } from 'react';

let cache = null; // { feed, at }
const FRESH_MS = 15 * 60 * 1000;

export function newsUrl() {
  return `${import.meta.env.BASE_URL || '/'}news.json`;
}

export async function loadNews({ force = false } = {}) {
  if (!force && cache && Date.now() - cache.at < FRESH_MS) return cache.feed;
  const res = await fetch(newsUrl(), { cache: force ? 'reload' : 'default' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const feed = await res.json();
  if (!feed || !Array.isArray(feed.items)) throw new Error('Not a news file');
  cache = { feed, at: Date.now() };
  return feed;
}

/** { feed, status: 'loading' | 'ready' | 'missing', refresh } */
export function useNewsFeed() {
  const [state, setState] = useState(() => (cache ? { feed: cache.feed, status: 'ready' } : { feed: null, status: 'loading' }));
  const run = (force) => {
    setState((s) => ({ ...s, status: s.feed ? 'ready' : 'loading' }));
    loadNews({ force })
      .then((feed) => setState({ feed, status: 'ready' }))
      .catch(() => setState((s) => ({ feed: s.feed, status: s.feed ? 'ready' : 'missing' })));
  };
  useEffect(() => {
    run(false);
  }, []);
  return { ...state, refresh: () => run(true) };
}

export function resetNewsCache() {
  cache = null;
}
