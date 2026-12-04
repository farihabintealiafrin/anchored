import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../../store/index.js';
import { shuffled } from '../../store/selectors/calm.js';

/** Shared shuffle + next/previous + auto-cycle for quotes and du'as. */
export function useShuffle(collection, { seed, firstSeedKey, favouritesOnly, auto, everyMs }) {
  const byId = useStore((s) => s.collections[collection]);
  // The order is fixed while the Sanctuary is open; edits show up without reshuffling everything.
  const order = useMemo(() => shuffled(Object.values(byId || {}), seed, { firstSeedKey, favouritesOnly }).map((x) => x.id), [seed, favouritesOnly, Object.keys(byId || {}).length]); // eslint-disable-line react-hooks/exhaustive-deps
  // Very long texts (the istikhara du'a) live in the Faith room's bank, not the no-scroll Sanctuary.
  const items = order.map((id) => byId?.[id]).filter((x) => x && !x.deletedAt && !x.long);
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

/** Previous · ♥ · Next, then small toggles for auto-cycle and favourites-only, in two compact rows. */
export function ShuffleControls({ what, shuffle, item, collection, auto, onAuto, favOnly, onFavOnly, onEdit }) {
  const chip = (on) => `flex min-h-11 items-center gap-1 rounded-full px-3 text-xs ${on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink'}`;
  return (
    <div className="mt-3 flex w-full flex-col items-center gap-2">
      <div className="flex items-center justify-center gap-2">
        <button type="button" onClick={shuffle.prev} className="min-h-11 rounded-full bg-surface-2 px-4 text-sm text-ink" aria-label={`Previous ${what}`}>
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
        <button type="button" onClick={shuffle.next} className="min-h-11 rounded-full bg-surface-2 px-4 text-sm text-ink" aria-label={`Next ${what}`}>
          Next →
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button type="button" role="switch" aria-checked={!!auto} onClick={() => onAuto(!auto)} className={chip(auto)} aria-label="Auto: change slowly on its own">
          ⟳ Auto
        </button>
        <button type="button" role="switch" aria-checked={!!favOnly} onClick={() => onFavOnly(!favOnly)} className={chip(favOnly)}>
          ♥ Only favourites
        </button>
        {onEdit && (
          <button type="button" onClick={onEdit} className={chip(false)} aria-label={`Add or edit your ${what}s`}>
            ✎ Edit
          </button>
        )}
        {shuffle.count > 0 && (
          <span className="px-1 text-xs text-muted">
            {shuffle.index + 1}/{shuffle.count}
          </span>
        )}
      </div>
    </div>
  );
}
