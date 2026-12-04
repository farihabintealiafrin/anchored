// Hooks that give rooms live, derived data from the one store.
import { useMemo } from 'react';
import { useStore } from './index.js';
import { buildHabitContext } from './selectors/habits.js';
import { liveList } from './records.js';
import { dayKey } from '../lib/dates.js';
import { useNow } from '../hooks/useNow.js';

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
