// React hooks for reading the store without needless re-renders.
import { useMemo } from 'react';
import { useStore } from './index.js';
import { settingsFrom, liveList, recentlyRemoved } from './selectors/core.js';

export function useSettings() {
  const byId = useStore((s) => s.collections.settings);
  return useMemo(() => settingsFrom(byId), [byId]);
}

export function useList(collection, sortKey) {
  const byId = useStore((s) => s.collections[collection]);
  return useMemo(() => liveList(byId, sortKey), [byId, sortKey]);
}

export function useRecentlyRemoved() {
  const collections = useStore((s) => s.collections);
  return useMemo(() => recentlyRemoved(collections), [collections]);
}

export function useActions() {
  return useStore.getState();
}
