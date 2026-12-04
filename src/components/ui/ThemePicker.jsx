import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { THEMES } from '../../themes/themes.js';
import { Icon } from './RoomIcon.jsx';

const LIST_WIDTH = 320; // 20rem, so every name fits on one line
const MARGIN = 8;
const SHEET_BELOW = 640; // phones get a bottom sheet

/** Three stripes: the theme's background, surface and accent. */
export function Swatch({ theme, size = 'md' }) {
  const h = size === 'lg' ? 'h-7 w-4' : 'h-5 w-3';
  return (
    <span aria-hidden="true" className="flex shrink-0 overflow-hidden rounded-full border border-black/20">
      <span className={h} style={{ background: theme.tokens['--bg'] }} />
      <span className={h} style={{ background: theme.tokens['--surface'] }} />
      <span className={h} style={{ background: theme.tokens['--accent'] }} />
    </span>
  );
}

/** Where the open list goes: below the button (or above, if there's no room), always inside the screen. */
export function placeList(rect, vw, vh, listHeight, width = LIST_WIDTH) {
  const w = Math.min(width, vw - MARGIN * 2);
  const left = Math.min(Math.max(MARGIN, rect.right - w), vw - w - MARGIN);
  const below = rect.bottom + MARGIN;
  const fitsBelow = below + listHeight <= vh - MARGIN;
  const top = fitsBelow ? below : Math.max(MARGIN, rect.top - MARGIN - listHeight);
  return { left, top, width: w };
}

/**
 * Theme picker. Closed, it is just the theme's swatch (the name is in its label and tooltip).
 * Open, it lists every theme with its swatch and full name, the chosen one ticked. On a laptop
 * it opens as a popover that always stays on screen; on a phone, as a bottom sheet.
 * A custom listbox so every option is drawn in readable theme colours. Arrow keys, Enter and Escape work.
 */
export default function ThemePicker({ value, onChange, label = 'Theme', compact = false }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState(null);
  const [sheet, setSheet] = useState(false);
  const ids = Object.keys(THEMES);
  const listId = useId();
  const btn = useRef(null);
  const list = useRef(null);
  const current = THEMES[value] || THEMES.oxford;

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isSheet = vw < SHEET_BELOW;
      setSheet(isSheet);
      if (!isSheet && btn.current) setPos(placeList(btn.current.getBoundingClientRect(), vw, vh, list.current?.offsetHeight || ids.length * 48 + 16));
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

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
    if (e.key === 'Home') (e.preventDefault(), setActive(0));
    if (e.key === 'End') (e.preventDefault(), setActive(ids.length - 1));
    if (e.key === 'Enter' || e.key === ' ') (e.preventDefault(), choose(ids[active]));
    if (e.key === 'Escape' || e.key === 'Tab') (setOpen(false), btn.current?.focus());
  }

  const options = (
    <ul
      ref={list}
      id={listId}
      role="listbox"
      tabIndex={-1}
      aria-label={label}
      aria-activedescendant={`${listId}-${ids[active]}`}
      onKeyDown={onKey}
      data-testid="theme-list"
      className={
        sheet
          ? 'anim-rise fixed inset-x-0 bottom-0 z-[61] max-h-[75vh] overflow-y-auto rounded-t-3xl border-t border-line bg-surface p-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-ink shadow-2xl focus:outline-none'
          : 'anim-rise fixed z-[61] max-h-[80vh] overflow-y-auto rounded-soft border border-line bg-surface p-2 text-ink shadow-xl focus:outline-none'
      }
      style={sheet ? undefined : pos ? { left: pos.left, top: pos.top, width: pos.width } : { visibility: 'hidden', left: 0, top: 0, width: LIST_WIDTH }}
    >
      {sheet && <li role="presentation" aria-hidden="true" className="mx-auto mb-2 h-1 w-10 rounded-full bg-line" />}
      {sheet && (
        <li role="presentation" className="px-3 pb-2 font-heading text-xl">
          {label}
        </li>
      )}
      {ids.map((id, i) => (
        <li
          key={id}
          id={`${listId}-${id}`}
          role="option"
          aria-selected={value === id}
          onClick={() => choose(id)}
          onPointerEnter={() => setActive(i)}
          className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 ${i === active ? 'bg-surface-2' : ''} ${value === id ? 'font-semibold' : ''}`}
        >
          <Swatch theme={THEMES[id]} />
          <span className="min-w-0 flex-1">{THEMES[id].label}</span>
          {value === id && <Icon name="Check" size={18} className="text-accent" />}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="relative">
      <button
        ref={btn}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${current.label}`}
        title={`${label}: ${current.label}`}
        onClick={() => setOpen(!open)}
        className={
          compact
            ? 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink'
            : 'flex min-h-11 w-full max-w-xs items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm text-ink'
        }
      >
        <Swatch theme={current} />
        {!compact && <span className="min-w-0 flex-1 truncate text-left">{current.label}</span>}
        {!compact && <Icon name="ChevronDown" size={16} className="ml-auto" />}
      </button>
      {open &&
        createPortal(
          <>
            {sheet && <div aria-hidden="true" className="fixed inset-0 z-[60] bg-black/30" />}
            {options}
          </>,
          document.body
        )}
    </div>
  );
}
