// Selectors: everything shown on screen is worked out from records here.
import { DEFAULT_SETTINGS } from '../../config/app.js';
import { liveList, recentlyRemoved } from '../records.js';

/** Settings = her saved choices layered over the gentle defaults. */
export function settingsFrom(settingsById) {
  const rec = Object.values(settingsById || {}).find((r) => !r.deletedAt);
  if (!rec) return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...rec,
    prayer: { ...DEFAULT_SETTINGS.prayer, ...(rec.prayer || {}) },
    themePerRoom: { ...DEFAULT_SETTINGS.themePerRoom, ...(rec.themePerRoom || {}) },
    calm: { ...DEFAULT_SETTINGS.calm, ...(rec.calm || {}) },
    news: { ...DEFAULT_SETTINGS.news, ...(rec.news || {}) },
    reminders: { ...DEFAULT_SETTINGS.reminders, ...(rec.reminders || {}) },
    plan: { ...DEFAULT_SETTINGS.plan, ...(rec.plan || {}), links: { ...DEFAULT_SETTINGS.plan.links, ...(rec.plan?.links || {}) } },
  };
}

export function countLive(collections) {
  const out = {};
  for (const [c, byId] of Object.entries(collections)) {
    const n = Object.values(byId || {}).filter((r) => !r.deletedAt).length;
    if (n) out[c] = n;
  }
  return out;
}

export { liveList, recentlyRemoved };
