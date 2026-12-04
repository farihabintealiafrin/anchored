import { NavLink } from 'react-router-dom';
import { ROOMS, MOBILE_PRIMARY } from '../../config/rooms.js';
import { APP_NAME } from '../../config/app.js';
import { useUi } from './uiStore.js';
import Modal from '../ui/Modal.jsx';

const GROUPS = [
  { id: 'main', label: 'Daily' },
  { id: 'growth', label: 'Growth' },
  { id: 'care', label: 'Care' },
  { id: 'system', label: '' },
];

const linkClass = ({ isActive }) =>
  `flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 transition duration-300 ${
    isActive ? 'bg-surface text-ink font-semibold shadow-sm' : 'text-[color:var(--shell-text)] hover:bg-white/10'
  }`;

export function Sidebar() {
  return (
    <nav aria-label="Rooms" className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-4 overflow-y-auto p-4 md:flex">
      <p className="px-3 font-heading text-3xl text-[color:var(--shell-text)]">⚓ {APP_NAME}</p>
      {GROUPS.map((g) => (
        <div key={g.id}>
          {g.label && <p className="px-3 pb-1 text-xs uppercase tracking-widest text-[color:var(--shell-muted)]">{g.label}</p>}
          <ul className="flex flex-col gap-1">
            {ROOMS.filter((r) => r.group === g.id).map((r) => (
              <li key={r.id}>
                <NavLink to={r.path} end={r.path === '/'} className={linkClass}>
                  <span aria-hidden="true">{r.icon}</span>
                  {r.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function BottomBar() {
  const { navMore, open, close } = useUi();
  const primary = ROOMS.filter((r) => MOBILE_PRIMARY.includes(r.id));
  const rest = ROOMS.filter((r) => !MOBILE_PRIMARY.includes(r.id));
  const tab = ({ isActive }) =>
    `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-accent font-semibold' : 'text-muted'}`;
  return (
    <>
      <nav aria-label="Rooms" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {primary.map((r) => (
          <NavLink key={r.id} to={r.path} end={r.path === '/'} className={tab}>
            <span aria-hidden="true" className="text-lg">
              {r.icon}
            </span>
            {r.label.split(' ')[0]}
          </NavLink>
        ))}
        <button className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs text-muted" onClick={() => open('navMore')}>
          <span aria-hidden="true" className="text-lg">
            ☰
          </span>
          More
        </button>
      </nav>
      <Modal open={navMore} onClose={() => close('navMore')} title="All rooms" variant="sheet">
        <ul className="grid grid-cols-2 gap-2">
          {rest.map((r) => (
            <li key={r.id}>
              <NavLink
                to={r.path}
                onClick={() => close('navMore')}
                className="flex min-h-14 items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 text-ink"
              >
                <span aria-hidden="true">{r.icon}</span>
                {r.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}
