import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './RoomIcon.jsx';

/**
 * A dropdown of tags with a tick box each, so she can filter by one tag or several at once.
 * "Any" shows things with at least one chosen tag; "All" only things that have every one.
 */
export default function TagFilter({ tags = [], selected = [], onChange, mode = 'any', onMode, label = 'Filter by tags' }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const listId = useId();
  useEffect(() => {
    if (!open) return;
    const close = (e) => !box.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  const toggle = (t) => onChange(selected.includes(t) ? selected.filter((x) => x !== t) : [...selected, t]);
  const summary = selected.length === 0 ? 'All tags' : selected.length === 1 ? selected[0] : `${selected.length} tags`;
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${label}: ${summary}`}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-semibold text-ink hover:bg-line"
      >
        <Icon name="Tag" size={16} /> <span className="max-w-40 truncate">{summary}</span> <Icon name="ChevronDown" size={14} />
      </button>
      {open && (
        <div id={listId} className="absolute left-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-surface p-3 text-ink shadow-lg">
          {!tags.length ? (
            <p className="text-sm text-muted">No tags yet. Add some when you edit a course.</p>
          ) : (
            <>
              <fieldset className="flex max-h-64 flex-col overflow-y-auto">
                <legend className="sr-only">{label}</legend>
                {tags.map((t) => (
                  <label key={t} className="flex min-h-11 items-center gap-2 text-sm">
                    <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={selected.includes(t)} onChange={() => toggle(t)} />
                    {t}
                  </label>
                ))}
              </fieldset>
              {onMode && selected.length > 1 && (
                <div className="mt-2 flex items-center gap-2 border-t border-line pt-2 text-sm" role="group" aria-label="How to match">
                  Show ones with
                  {[
                    ['any', 'any of these'],
                    ['all', 'all of these'],
                  ].map(([m, l]) => (
                    <button key={m} type="button" aria-pressed={mode === m} onClick={() => onMode(m)} className={`min-h-11 rounded-full px-3 ${mode === m ? 'bg-accent text-accent-ink' : 'bg-surface-2 hover:bg-line'}`}>
                      {l}
                    </button>
                  ))}
                </div>
              )}
              <div className="mt-2 flex justify-between gap-2 border-t border-line pt-2">
                <button type="button" className="min-h-11 text-sm underline underline-offset-4" onClick={() => onChange([])} disabled={!selected.length}>
                  Clear
                </button>
                <button type="button" className="min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-accent-ink" onClick={() => setOpen(false)}>
                  Done
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
