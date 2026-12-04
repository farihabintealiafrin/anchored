// Hooks that give rooms live, derived data from the one store.
import { useMemo } from 'react';
import { useStore } from './index.js';
import { buildHabitContext } from './selectors/habits.js';
import { liveList } from './records.js';
import { dayKey, minutesUntil } from '../lib/dates.js';
import { useNow } from '../hooks/useNow.js';
import { useSettings } from './hooks.js';

export function useCollections() {
  return useStore((s) => s.collections);
}

export function useHabitContext() {
  const collections = useCollections();
  return useMemo(() => buildHabitContext(collections), [collections]);
}

export function useToday() {
  const now = useNow();
  return dayKey(now);
}

export function useDayLog(date) {
  const byId = useStore((s) => s.collections.dayLog);
  return useMemo(() => Object.values(byId || {}).find((d) => d.date === date && !d.deletedAt) || { date }, [byId, date]);
}

export function setDay(date, patch) {
  return useStore.getState().upsertKeyed('dayLog', date, { date, ...patch });
}

export function useModes() {
  const byId = useStore((s) => s.collections.dayModeTemplate);
  return useMemo(() => liveList(byId, 'order'), [byId]);
}

export function useHabits() {
  const byId = useStore((s) => s.collections.habit);
  return useMemo(() => liveList(byId, 'order').filter((h) => !h.archived), [byId]);
}

/** Today's mode template (or null). */
export function useTodayMode() {
  const today = useToday();
  const log = useDayLog(today);
  const modes = useModes();
  return modes.find((m) => m.key === log.mode) || null;
}

/**
 * The night's clock-out state. Before 4 AM still counts as last night,
 * so the ritual done after midnight is saved to the evening it belongs to.
 */
export function useClockOut() {
  const now = useNow();
  const { clockOutTime } = useSettings();
  const lateNight = now.getHours() < 4;
  const nightKey = lateNight ? dayKey(new Date(now.getTime() - 4 * 3600000)) : dayKey(now);
  const log = useDayLog(nightKey);
  const minutesLeft = lateNight ? 0 : minutesUntil(clockOutTime, now);
  const clockedOut = minutesLeft <= 0;
  return { now, nightKey, clockOutTime, minutesLeft, clockedOut, shutdownDone: !!log.shutdownDone, evening: clockedOut || !!log.shutdownDone };
}
