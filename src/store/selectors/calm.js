// Calm Sanctuary and clock-out selectors. Everything here is worked out live.
import { isLive } from '../records.js';
import { rangeKeys, shiftKey, weekStartKey } from '../../lib/days.js';

const liveOf = (collections, c) => Object.values(collections[c] || {}).filter(isLive);

/** A tiny seeded random, so a shuffle stays put while the Sanctuary is open. */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Shuffled order for quotes or du'as. `firstSeedKey` (the bumblebee) always comes first.
 * With `favouritesOnly`, only hearted ones (falls back to all if none are hearted).
 */
export function shuffled(list, seed, { firstSeedKey = null, favouritesOnly = false } = {}) {
  let pool = list.filter(isLive);
  if (favouritesOnly) {
    const fav = pool.filter((x) => x.favourite);
    if (fav.length) pool = fav;
  }
  const first = firstSeedKey ? pool.find((x) => x.seedKey === firstSeedKey) : null;
  const rest = pool.filter((x) => x !== first);
  const rand = rng(seed);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return first ? [first, ...rest] : rest;
}

/** One Note from past me for this moment ('calm' or 'lowEnergy'). */
export function noteFor(collections, where, seed = 0) {
  const notes = liveOf(collections, 'noteFromPastMe').filter((n) => !n.showOn?.length || n.showOn.includes(where));
  if (!notes.length) return null;
  return notes[Math.abs(Math.floor(seed)) % notes.length];
}

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm || '').split(':').map(Number);
  return Number.isFinite(h) ? h * 60 + (m || 0) : null;
};

export const ON_TIME_GRACE_MINUTES = 15;

/** Did she rest on time that night? Shutdown done by her clock-out time (with a little grace). */
export function clockedOutOnTime(dayLog, fallbackTarget = '21:30') {
  if (!dayLog?.shutdownDone) return false;
  if (!dayLog.shutdownAt) return true;
  const at = new Date(dayLog.shutdownAt);
  let mins = at.getHours() * 60 + at.getMinutes();
  if (mins < 4 * 60) mins += 24 * 60; // after midnight belongs to the night before
  const target = toMinutes(dayLog.clockOutTarget || fallbackTarget);
  return target === null || mins <= target + ON_TIME_GRACE_MINUTES;
}

/** Last `weeks` weeks (Mon–Sun): nights rested on time, and nights the ritual happened at all. */
export function weeklyClockOuts(collections, today, weeks = 8, fallbackTarget = '21:30') {
  const logs = new Map(liveOf(collections, 'dayLog').map((d) => [d.date, d]));
  const thisWeek = weekStartKey(today);
  const out = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const start = shiftKey(thisWeek, -7 * w);
    const end = shiftKey(start, 6);
    const days = rangeKeys(start, end > today ? today : end);
    const onTime = days.filter((k) => clockedOutOnTime(logs.get(k), fallbackTarget)).length;
    const ritual = days.filter((k) => logs.get(k)?.shutdownDone).length;
    out.push({ week: start, label: start.slice(5).replace('-', '/'), onTime, later: ritual - onTime, nights: days.length });
  }
  return out;
}

/** Evening view: once clock-out time has passed, or once the ritual is done. */
export function isEvening(dayLog, minutesLeft) {
  return !!dayLog?.shutdownDone || minutesLeft <= 0;
}

// ---------- Small lights ----------
// Tiny moments of warmth she already keeps in Heart → Well-being (good things, savouring and acts
// of kindness, each can carry a photo). On heavy days one is drawn at random; nothing is copied.
export const SMALL_LIGHT_KINDS = ['goodThing', 'savouring', 'kindness'];

export function smallLights(collections) {
  return liveOf(collections, 'wellbeingEntry').filter((e) => SMALL_LIGHT_KINDS.includes(e.kind) && String(e.text || '').trim());
}

/** One small light, picked by `seed`; a different one than `notId` when there is a choice. */
export function smallLightFor(collections, seed = 0, notId = null) {
  const all = smallLights(collections).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const pool = all.length > 1 ? all.filter((e) => e.id !== notId) : all;
  if (!pool.length) return null;
  return pool[rng(seed + 1)() * pool.length | 0];
}
