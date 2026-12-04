import { useEffect, useId, useRef, useState } from 'react';
import { THEMES } from '../../themes/themes.js';

/**
 * Theme picker with colour swatches. A custom listbox (instead of a native <select>)
 * so every option is drawn in readable theme colours. Arrow keys, Enter and Escape work.
 */
export default function ThemePicker({ value, onChange, label = 'Theme', compact = false }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ids = Object.keys(THEMES);
  const listId = useId();
  const btn = useRef(null);
  const list = useRef(null);

  useEffect(() => {
    if (!open) return;
    setActive(Math.max(0, ids.indexOf(value)));
    list.current?.focus();
    const close = (e) => !list.current?.contains(e.target) && !btn.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  function choose(id) {
    onChange(id);
    setOpen(false);
    btn.current?.focus();
  }

  function onKey(e) {
    if (e.key === 'ArrowDown') (e.preventDefault(), setActive((a) => (a + 1) % ids.length));
    if (e.key === 'ArrowUp') (e.preventDefault(), setActive((a) => (a - 1 + ids.length) % ids.length));
    if (e.key === 'Enter' || e.key === ' ') (e.preventDefault(), choose(ids[active]));
    if (e.key === 'Escape') (setOpen(false), btn.current?.focus());
  }

  const swatch = (t) => (
    <span aria-hidden="true" className="flex shrink-0 overflow-hidden rounded-full border border-black/20">
      <span className="h-5 w-3" style={{ background: t.tokens['--bg'] }} />
      <span className="h-5 w-3" style={{ background: t.tokens['--surface'] }} />
      <span className="h-5 w-3" style={{ background: t.tokens['--accent'] }} />
    </span>
  );

  return (
    <div className="relative">
      <button
        ref={btn}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${label}: ${THEMES[value]?.label}`}
        title={THEMES[value]?.label}
        onClick={() => setOpen(!open)}
        className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm text-ink ${
          compact ? 'w-[4.5rem] lg:w-52' : 'w-full max-w-xs'
        }`}
      >
        {swatch(THEMES[value] || THEMES.oxford)}
        <span className={`min-w-0 flex-1 truncate text-left ${compact ? 'hidden lg:block' : ''}`}>{THEMES[value]?.label}</span>
        <span aria-hidden="true" className="ml-auto">
          ▾
        </span>
      </button>
      {open && (
        <ul
          ref={list}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${listId}-${ids[active]}`}
          onKeyDown={onKey}
          className="anim-rise absolute right-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-soft border border-line bg-surface p-2 text-ink shadow-xl"
        >
          {ids.map((id, i) => (
            <li
              key={id}
              id={`${listId}-${id}`}
              role="option"
              aria-selected={value === id}
              onClick={() => choose(id)}
              onPointerEnter={() => setActive(i)}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 ${i === active ? 'bg-surface-2' : ''} ${value === id ? 'font-semibold' : ''}`}
            >
              {swatch(THEMES[id])}
              <span title={THEMES[id].label}>{THEMES[id].label}</span>
              {value === id && <span className="ml-auto" aria-hidden="true">✓</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
