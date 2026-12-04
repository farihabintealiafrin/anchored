import { NavLink } from 'react-router-dom';

/** Room sub-navigation (each tab is its own route, so back works). */
export default function Tabs({ tabs }) {
  return (
    <nav aria-label="Sections" className="-mx-1 flex gap-1 overflow-x-auto pb-1">
      {tabs.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.end}
          className={({ isActive }) =>
            `min-h-11 shrink-0 rounded-full px-4 py-2 text-sm transition ${isActive ? 'bg-surface font-semibold text-ink shadow-sm' : 'text-[color:var(--shell-text)] hover:bg-white/10'}`
          }
        >
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}
