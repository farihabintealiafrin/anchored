// The focus timer (Pomodoro). Kept on this device so a refresh doesn't lose it.
import { create } from 'zustand';
import { useStore } from '../../store/index.js';

const KEY = 'anchored-focus';
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
};
const save = (v) => {
  try {
    if (v) localStorage.setItem(KEY, JSON.stringify(v));
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
};

export const useFocus = create((set, get) => ({
  running: load(),
  finished: null,

  /** link: { kind: 'task'|'habit'|'goal'|'other', id, label }, bundle: { pairId, shouldDo, wantTo } */
  start({ minutes = 25, link = null, bundle = null }) {
    const running = { start: new Date().toISOString(), minutes, link, bundle };
    save(running);
    set({ running, finished: null });
  },

  cancel() {
    save(null);
    set({ running: null });
  },

  /** Logs the minutes to the right place and reveals the reward if there was one. */
  complete({ early = false } = {}) {
    const r = get().running;
    if (!r) return;
    const minutes = early ? Math.max(1, Math.round((Date.now() - Date.parse(r.start)) / 60000)) : r.minutes;
    useStore.getState().add('focusSession', {
      start: r.start,
      minutes,
      planned: r.minutes,
      finished: true,
      linkKind: r.link?.kind || null,
      linkId: r.link?.id || null,
      label: r.link?.label || r.bundle?.shouldDo || null,
      bundlePairId: r.bundle?.pairId || null,
      shouldDo: r.bundle?.shouldDo || null,
      wantTo: r.bundle?.wantTo || null,
    });
    const date = new Date(r.start);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const s = useStore.getState();
    const linkedHabit = r.link?.kind === 'habit' ? s.collections.habit?.[r.link.id] : null;
    if (r.link?.kind === 'quran' || linkedHabit?.autoSource === 'quranLog') {
      // Minutes spent with the Quran land in the Quran log (which ticks Reciting Quran by itself).
      s.add('quranLog', { date: key, minutes, fromFocus: true });
    } else if (r.link?.kind === 'book' && r.link.id) {
      // Reading time lands on the book; course hours are counted from focus sessions.
      s.add('readingSession', { bookId: r.link.id, date: key, minutes });
    } else if (r.link?.kind === 'habit' && r.link.id) {
      // Minutes spent on a habit tick it off for today.
      const existing = Object.values(s.collections.habitEntry || {}).find((e) => e.habitId === r.link.id && e.date === key && !e.deletedAt);
      if (existing?.level !== 'full') {
        s.upsertKeyed('habitEntry', `${r.link.id}:${key}`, { habitId: r.link.id, date: key, level: 'full', time: r.start.slice(11, 16), note: `${minutes} focused minutes` });
      }
    }
    save(null);
    set({ running: null, finished: { ...r, minutes } });
  },

  dismiss() {
    set({ finished: null });
  },
}));
