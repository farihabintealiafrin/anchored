// News: the balanced daily mix, the headline list and her saved stories.
// The mix is worked out fresh from the feed and her lens labels; it is never stored.
import { NEWS_SOURCES, STOIC_SOURCE, sourceById } from '../../data/newsSources.js';

export const DEFAULT_MIX = 5;

/** Her lens for a source: 'aligned', 'neutral', 'challenging' or 'off'. Unset means neutral. */
export function lensOf(settings, sourceId) {
  return settings?.news?.lens?.[sourceId] || 'neutral';
}

/** How many of each lens make up a mix of `n`: about 3 : 1 : 1 for five. */
export function mixShape(n = DEFAULT_MIX) {
  const size = Math.max(3, Math.min(12, Math.round(Number(n) || DEFAULT_MIX)));
  const challenging = Math.max(1, Math.round(size * 0.2));
  const neutral = Math.max(1, Math.round(size * 0.2));
  return { aligned: size - challenging - neutral, neutral, challenging, size };
}

// A small seeded random, so the day's mix stays the same every time she opens it.
function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** News items only (no Daily Stoic), newest first, without duplicates or hidden sources. */
export function newsItems(feed, settings) {
  const seen = new Set();
  const known = new Set(NEWS_SOURCES.map((s) => s.id));
  return (feed?.items || [])
    .filter((i) => known.has(i.source) && lensOf(settings, i.source) !== 'off')
    .filter((i) => {
      const key = i.url || i.title;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => String(b.published || '').localeCompare(String(a.published || '')));
}

/**
 * Today's balanced mix: about 3 from her usual lens, 1 from neutral ground and 1 from
 * another view. Picks spread across sources, prefer the last 36 hours, and stay the same
 * all day. If a lens has nothing, the gap is filled from neutral ground (then anything),
 * and the card says which lens it really came from.
 */
export function dailyMix(feed, settings, date, now = Date.now()) {
  const shape = mixShape(settings?.news?.perDay);
  const items = newsItems(feed, settings);
  const recent = items.filter((i) => !i.published || now - Date.parse(i.published) < 36 * 3600000);
  const pool = recent.length >= shape.size ? recent : items;
  const rand = seeded(`${date}:anchored-news`);
  const byLens = { aligned: [], neutral: [], challenging: [] };
  for (const i of shuffled(pool, rand)) byLens[lensOf(settings, i.source)]?.push(i);

  const used = new Set();
  const usedSources = new Map();
  const take = (list) => {
    // Prefer a source not used yet today, so five stories come from several papers.
    const fresh = list.filter((i) => !used.has(i.url));
    const pick = fresh.find((i) => !usedSources.has(i.source)) || fresh[0];
    if (!pick) return null;
    used.add(pick.url);
    usedSources.set(pick.source, (usedSources.get(pick.source) || 0) + 1);
    return pick;
  };

  const out = [];
  for (const lens of ['aligned', 'neutral', 'challenging']) {
    for (let k = 0; k < shape[lens]; k++) {
      const pick = take(byLens[lens]) || take(byLens.neutral) || take(Object.values(byLens).flat());
      if (pick) out.push({ ...pick, slot: lens, lens: lensOf(settings, pick.source) });
    }
  }
  return out;
}

/** The newest Daily Stoic piece, for its one quiet slot. */
export function stoicPick(feed) {
  return (feed?.items || [])
    .filter((i) => i.source === STOIC_SOURCE.id)
    .sort((a, b) => String(b.published || '').localeCompare(String(a.published || '')))[0] || null;
}

/** Headlines filtered by region and source. */
export function filterNews(feed, settings, { region = 'all', source = 'all' } = {}) {
  return newsItems(feed, settings).filter((i) => {
    const s = sourceById(i.source);
    if (region !== 'all' && s?.region !== region) return false;
    if (source !== 'all' && i.source !== source) return false;
    return true;
  });
}

/** True when she hasn't labelled any source yet, so the mix is all neutral ground. */
export function lensesUnset(settings) {
  const lens = settings?.news?.lens || {};
  return !NEWS_SOURCES.some((s) => lens[s.id] === 'aligned' || lens[s.id] === 'challenging');
}

/** Saved stories: "read later" first (oldest saved first), then the ones she has read. */
export function savedNews(collections) {
  const list = Object.values(collections?.newsSaved || {}).filter((r) => !r.deletedAt);
  const later = list.filter((r) => r.status !== 'read').sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const read = list.filter((r) => r.status === 'read').sort((a, b) => String(b.readOn || b.updatedAt).localeCompare(String(a.readOn || a.updatedAt)));
  return { later, read };
}

export function savedByUrl(collections) {
  const map = new Map();
  for (const r of Object.values(collections?.newsSaved || {})) if (!r.deletedAt && r.url) map.set(r.url, r);
  return map;
}

/** How old the headlines are, in plain words. */
export function freshnessLabel(fetchedAt, now = Date.now()) {
  if (!fetchedAt) return '';
  const mins = Math.max(0, Math.round((now - Date.parse(fetchedAt)) / 60000));
  if (mins < 60) return 'Gathered within the hour';
  const h = Math.round(mins / 60);
  if (h < 24) return `Gathered about ${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  return `Gathered ${d} day${d === 1 ? '' : 's'} ago`;
}
