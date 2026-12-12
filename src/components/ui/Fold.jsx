import { useEffect, useId, useState } from 'react';
import Card from './Card.jsx';
import { Icon } from './RoomIcon.jsx';

// Which long sections she has folded away. Kept on this device only: it is about how the
// screen looks here, not her data, so it never syncs.
const KEY = 'anchored.folds';

function readFolds() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
}

export function foldState(id, fallback) {
  const v = readFolds()[id];
  return typeof v === 'boolean' ? v : fallback;
}

function saveFold(id, open) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readFolds(), [id]: open }));
  } catch {
    /* Private browsing: it simply won't be remembered. */
  }
}

/** Open/closed for one section, remembered on this device. */
export function useFold(id, defaultOpen = true, force = false) {
  const [open, setOpen] = useState(() => force || foldState(id, defaultOpen));
  useEffect(() => {
    if (force) setOpen(true);
  }, [force]);
  return [
    open,
    (next) => {
      const v = typeof next === 'function' ? next(open) : next;
      setOpen(v);
      saveFold(id, v);
    },
  ];
}

/**
 * A section she can fold away (`name` is what remembers it) so long lists don't push everything else down the page.
 * The title row is one button (Enter or Space toggles it); `summary` shows a short line
 * while it is folded, e.g. "12 of 99 memorised". `card={false}` gives a plain sub-section.
 */
export default function Fold({ name, title, icon, sub, summary, action, defaultOpen = true, forceOpen = false, card = true, className = '', headingLevel = 2, children, ...rest }) {
  const [open, setOpen] = useFold(name, defaultOpen, forceOpen);
  const bodyId = useId();
  const H = `h${headingLevel}`;
  const head = (
    <div className="flex flex-wrap items-start gap-2">
      <H className={`min-w-[12rem] flex-1 ${card ? 'font-heading text-2xl' : 'text-base font-semibold'}`}>
        <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center gap-2 rounded-xl text-left">
          {icon && <Icon name={icon} size={card ? 20 : 16} className="text-accent" />}
          <span className="flex-1">{title}</span>
          <Icon name="ChevronDown" size={18} className={`text-muted transition-transform duration-300 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
          <span className="sr-only">{open ? '(tap to fold away)' : '(tap to open)'}</span>
        </button>
      </H>
      {open && action}
    </div>
  );
  const body = (
    <>
      {(open ? sub : summary || sub) && <p className="text-sm text-muted">{open ? sub : summary || sub}</p>}
      <div id={bodyId} hidden={!open} className={open ? 'mt-3' : ''}>
        {open && children}
      </div>
    </>
  );
  if (!card)
    return (
      <section className={`rounded-2xl border border-line p-3 ${className}`} {...rest}>
        {head}
        {body}
      </section>
    );
  return (
    <Card className={className} {...rest}>
      {head}
      {body}
    </Card>
  );
}
