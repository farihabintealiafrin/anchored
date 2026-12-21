import { useMemo, useState } from 'react';
import { Link, useInRouterContext, useLocation } from 'react-router-dom';
import Card from '../ui/Card.jsx';
import Modal from '../ui/Modal.jsx';
import Fold from '../ui/Fold.jsx';
import { Icon, RoomHeading } from '../ui/RoomIcon.jsx';
import { inputClass } from '../ui/Field.jsx';
import { GUIDE, GUIDE_ANYWHERE, guideFor, searchGuide, searchWhere } from '../../data/guide.js';
import { ROOMS } from '../../config/rooms.js';
import { useUi } from '../shell/uiStore.js';

const roomIcon = (name) => ROOMS.find((r) => r.label === name)?.icon || 'Compass';

/** One section of the guide: what it is for, what you can do, and how it links to the rest. */
export function GuideEntry({ entry, onNavigate, showRoom = false }) {
  return (
    <div className="flex flex-col gap-2">
      <p>{entry.purpose}</p>
      {entry.canDo.length > 0 && (
        <>
          <h4 className="text-sm font-semibold text-muted">What You Can Do</h4>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
            {entry.canDo.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </>
      )}
      {entry.connects.length > 0 && (
        <>
          <h4 className="text-sm font-semibold text-muted">How It Links Up</h4>
          <ul className="flex flex-col gap-1 text-sm">
            {entry.connects.map((c) => (
              <li key={c.text} className="flex items-start gap-2">
                <Icon name="Route" size={14} className="mt-1 shrink-0 text-accent" />
                <span>
                  {c.text}{' '}
                  {c.to && (
                    <Link to={c.to} onClick={onNavigate} className="font-semibold underline underline-offset-4">
                      Go there
                    </Link>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <Link to={entry.path} onClick={onNavigate} className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold underline underline-offset-4">
        Open {showRoom ? `${entry.room} → ` : ''}
        {entry.title}
        <Icon name="ChevronRight" size={14} />
      </Link>
    </div>
  );
}

/** "Where does this go?" as a short list of answers. */
function WhereList({ items }) {
  if (!items.length) return <p className="text-sm text-muted">Nothing matches those words. Try one shorter word?</p>;
  return (
    <ul className="flex flex-col divide-y divide-[color:var(--line)]">
      {items.map((w) => (
        <li key={w.thing} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
          <span>{w.thing}</span>
          <Link to={w.to} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold underline underline-offset-4">
            {w.place}
            <Icon name="ChevronRight" size={14} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Settings → Guide: every room and section, searchable, plus "Where does this go?". */
export function GuidePage() {
  const [q, setQ] = useState('');
  const entries = useMemo(() => searchGuide(q), [q]);
  const where = useMemo(() => searchWhere(q), [q]);
  const rooms = useMemo(() => {
    const out = [];
    for (const e of entries) {
      let group = out.find((g) => g.room === e.room);
      if (!group) out.push((group = { room: e.room, items: [] }));
      group.items.push(e);
    }
    return out;
  }, [entries]);
  const searching = q.trim().length > 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/settings" className="inline-flex min-h-11 items-center gap-1 text-sm text-[color:var(--shell-muted)] underline underline-offset-4">
          <Icon name="ChevronLeft" size={16} /> Settings
        </Link>
      </div>
      <RoomHeading icon="Compass">
        Guide
      </RoomHeading>
      <p className="-mt-4 max-w-prose text-[color:var(--shell-muted)]">
        Everything Anchored holds, what each part is for, and how the parts talk to each other. You never need all of it at once. The faint &ldquo;About this page&rdquo; link at the foot of each page (or Ctrl-K → About this page) opens just that page&apos;s part.
      </p>

      <label className="block">
        <span className="sr-only">Search the guide</span>
        <span className="relative block">
          <Icon name="Search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: exam, referee, letter, budget…" className={`${inputClass} pl-10`} />
        </span>
      </label>

      <Fold name="guide-where" title="Where Does This Go?" icon="Signpost" sub="When you have something in hand and aren't sure which room it belongs in." forceOpen={searching}>
        <WhereList items={where} />
      </Fold>

      {!searching && (
        <Card>
          <h2 className="mb-2 flex items-center gap-2 font-heading text-2xl">
            <Icon name="Sparkles" size={20} className="text-accent" />
            Anywhere in Anchored
          </h2>
          <ul className="flex flex-col gap-2 text-sm">
            {GUIDE_ANYWHERE.map((a) => (
              <li key={a.title}>
                <span className="font-semibold">{a.title}</span>: {a.text}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {rooms.length === 0 && searching && <p className="text-[color:var(--shell-muted)]">No section matches &ldquo;{q}&rdquo;. Try another word, or browse with the search empty.</p>}

      {rooms.map((g) => (
        <section key={g.room} className="flex flex-col gap-3" aria-label={g.room}>
          <h2 className="flex items-center gap-2 font-heading text-2xl text-[color:var(--shell-text)]">
            <Icon name={roomIcon(g.room)} size={22} className="text-[color:var(--shell-muted)]" />
            {g.room}
          </h2>
          {g.items.map((e) => (
            <Fold key={e.id} name={`guide-${e.id}`} title={e.title} defaultOpen={searching} forceOpen={searching} summary={e.purpose}>
              <GuideEntry entry={e} />
            </Fold>
          ))}
        </section>
      ))}
      <p className="text-sm text-[color:var(--shell-muted)]">{GUIDE.length} sections in all.</p>
    </div>
  );
}

/**
 * "About this page": a faint link at the foot of every page (and "About this page" in Ctrl-K)
 * opens the guide entry for the page she is on. Nothing sits beside the page title.
 */
export function PageHelp() {
  const inRouter = useInRouterContext();
  if (!inRouter) return null;
  return <PageHelpInner />;
}

function PageHelpInner() {
  const { pathname } = useLocation();
  const open = useUi((u) => u.pageHelp);
  const entry = guideFor(pathname);
  const close = () => useUi.getState().close('pageHelp');
  if (pathname.startsWith('/settings/guide')) return null;
  return (
    <>
      <div className="mt-10 flex justify-center">
        <button
          type="button"
          onClick={() => useUi.getState().open('pageHelp')}
          className="inline-flex min-h-11 items-center gap-1 px-3 text-xs text-[color:var(--shell-muted)] opacity-70 underline-offset-4 hover:underline hover:opacity-100"
        >
          About this page
        </button>
      </div>
      <Modal open={open} onClose={close} variant="sheet" title={entry.room === entry.title ? entry.title : `${entry.room} · ${entry.title}`}>
        <div className="flex flex-col gap-3">
          <GuideEntry entry={entry} onNavigate={close} />
          <Link to="/settings/guide" onClick={close} className="inline-flex min-h-11 items-center gap-1 self-start text-sm text-muted underline underline-offset-4">
            <Icon name="Compass" size={14} /> The whole guide, and &ldquo;Where does this go?&rdquo;
          </Link>
        </div>
      </Modal>
    </>
  );
}
