import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { titleCase } from '../../lib/titleCase.js';
import { Icon } from './RoomIcon.jsx';

/**
 * Room sub-navigation (each tab is its own route, so back works).
 * When the tabs don't all fit, there is no scrollbar: a soft ‹ or › appears on the side
 * where tabs are cut off, and tapping it moves the row along. Touch swipe still works.
 */
export default function Tabs({ tabs }) {
  const row = useRef(null);
  const { pathname } = useLocation();
  const [edges, setEdges] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
  }, []);

  useEffect(() => {
    const el = row.current;
    if (!el) return undefined;
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      el.removeEventListener('scroll', measure);
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  // Keep the open tab in view when arriving on a page further along the row.
  useEffect(() => {
    const el = row.current;
    const active = el?.querySelector('[aria-current="page"]');
    if (!active) return undefined;
    const centre = () => {
      el.scrollLeft = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
      measure();
    };
    centre();
    // Once the arrows have appeared the row is a little narrower, so centre it once more.
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(centre) : null;
    return () => raf != null && cancelAnimationFrame(raf);
  }, [pathname, measure]);

  const nudge = (dir) => {
    const el = row.current;
    if (!el) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.effects === 'reduced';
    el.scrollBy({ left: dir * Math.max(120, el.clientWidth * 0.6), behavior: reduce ? 'auto' : 'smooth' });
  };

  const arrow = (dir) => (
    <button
      type="button"
      onClick={() => nudge(dir)}
      aria-label={dir < 0 ? 'Show earlier sections' : 'Show more sections'}
      title={dir < 0 ? 'Earlier sections' : 'More sections'}
      className="flex min-h-11 w-9 shrink-0 items-center justify-center rounded-full text-[color:var(--shell-text)] hover:bg-white/10"
    >
      <Icon name={dir < 0 ? 'ChevronLeft' : 'ChevronRight'} size={20} />
    </button>
  );

  return (
    <div className="-mx-1 flex min-w-0 items-center gap-1">
      {edges.left && arrow(-1)}
      <nav ref={row} aria-label="Sections" className="no-scrollbar relative flex min-w-0 flex-1 gap-1 overflow-x-auto">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `min-h-11 shrink-0 rounded-full px-4 py-2 text-sm transition ${isActive ? 'bg-surface font-semibold text-ink shadow-sm' : 'text-[color:var(--shell-text)] hover:bg-white/10'}`
            }
          >
            {titleCase(t.label)}
          </NavLink>
        ))}
      </nav>
      {edges.right && arrow(1)}
    </div>
  );
}
