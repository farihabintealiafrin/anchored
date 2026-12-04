import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../../store/index.js';
import { shuffled } from '../../store/selectors/calm.js';

/** Shared shuffle + next/previous + auto-cycle for quotes and du'as. */
export function useShuffle(collection, { seed, firstSeedKey, favouritesOnly, auto, everyMs }) {
  const byId = useStore((s) => s.collections[collection]);
  // The order is fixed while the Sanctuary is open; edits show up without reshuffling everything.
  const order = useMemo(() => shuffled(Object.values(byId || {}), seed, { firstSeedKey, favouritesOnly }).map((x) => x.id), [seed, favouritesOnly, Object.keys(byId || {}).length]); // eslint-disable-line react-hooks/exhaustive-deps
  const items = order.map((id) => byId?.[id]).filter((x) => x && !x.deletedAt);
  const [i, setI] = useState(0);
  const n = items.length;
  const go = (d) => setI((x) => (n ? (x + d + n) % n : 0));

  useEffect(() => {
    if (!auto || n < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), everyMs);
    return () => clearInterval(t);
  }, [auto, n, everyMs, i]);

  useEffect(() => setI(0), [favouritesOnly]);

  return { item: items[Math.min(i, Math.max(0, n - 1))], index: Math.min(i, n - 1), count: n, next: () => go(1), prev: () => go(-1) };
}

export function heart(collection, item) {
  if (item) useStore.getState().update(collection, item.id, { favourite: !item.favourite });
}

/** Previous · ♥ · Next, plus the auto-cycle and favourites-only toggles. */
export function ShuffleControls({ what, shuffle, item, collection, auto, onAuto, favOnly, onFavOnly, extra }) {
  return (
    <div className="mt-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button type="button" onClick={shuffle.prev} className="min-h-11 rounded-full bg-surface-2 px-4 text-ink" aria-label={`Previous ${what}`}>
          ← Previous
        </button>
        <button
          type="button"
          onClick={() => heart(collection, item)}
          aria-pressed={!!item?.favourite}
          aria-label={item?.favourite ? `Remove this ${what} from favourites` : `Add this ${what} to favourites`}
          className="min-h-11 min-w-11 rounded-full bg-surface-2 px-3 text-xl text-accent"
        >
          {item?.favourite ? '♥' : '♡'}
        </button>
        <button type="button" onClick={shuffle.next} className="min-h-11 rounded-full bg-surface-2 px-4 text-ink" aria-label={`Next ${what}`}>
          Next →
        </button>
        {extra}
      </div>
      <div className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-muted">
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!auto} onChange={(e) => onAuto(e.target.checked)} />
          Change slowly on its own
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!favOnly} onChange={(e) => onFavOnly(e.target.checked)} />
          Only my favourites
        </label>
        {shuffle.count > 0 && (
          <span className="flex min-h-11 items-center">
            {shuffle.index + 1} of {shuffle.count}
          </span>
        )}
      </div>
    </div>
  );
}
