import { NavLink } from 'react-router-dom';
import { ROOMS, MOBILE_PRIMARY } from '../../config/rooms.js';
import { APP_NAME } from '../../config/app.js';
import { useUi } from './uiStore.js';
import Modal from '../ui/Modal.jsx';
import RoomIcon from '../ui/RoomIcon.jsx';
import AnchorIcon from '../ui/AnchorIcon.jsx';
import SidebarDecor, { Fleuron } from './SidebarDecor.jsx';

const GROUPS = [
  { id: 'main', label: 'Daily' },
  { id: 'growth', label: 'Growth' },
  { id: 'care', label: 'Care' },
  { id: 'system', label: '' },
];

const linkClass = ({ isActive }) =>
  `group flex min-h-10 items-center gap-3 rounded-xl px-3 py-1.5 text-[15px] transition duration-300 ${
    isActive ? 'bg-surface text-ink font-semibold shadow-sm' : 'text-[color:var(--shell-text)] hover:bg-[color:color-mix(in_srgb,var(--shell-text)_10%,transparent)]'
  }`;

export function Sidebar() {
  return (
    <nav aria-label="Rooms" className="sidebar-panel sticky top-0 z-[2] isolate hidden h-dvh w-60 shrink-0 flex-col gap-3 overflow-y-auto px-3 py-4 md:flex">
      <SidebarDecor />
      <p className="flex items-center gap-2 px-3 pb-1 font-heading text-3xl text-[color:var(--shell-text)]">
        <AnchorIcon size={26} className="text-[color:var(--brand)]" />
        {APP_NAME}
      </p>
      <Fleuron />
      {GROUPS.map((g) => (
        <div key={g.id}>
          {g.label && <p className="px-3 pb-0.5 text-[10px] uppercase tracking-[0.18em] text-[color:var(--shell-muted)]">{g.label}</p>}
          <ul className="flex flex-col gap-0.5">
            {ROOMS.filter((r) => r.group === g.id).map((r) => (
              <li key={r.id}>
                <NavLink to={r.path} end={r.path === '/'} className={linkClass}>
                  {({ isActive }) => (
                    <>
                      <RoomIcon name={r.icon} className={isActive ? 'text-accent' : 'text-[color:var(--shell-muted)] group-hover:text-[color:var(--shell-text)]'} />
                      {r.label}
                    </>
                  )}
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
      <nav aria-label="Rooms" className="bottom-bar fixed inset-x-0 bottom-0 z-40 flex pb-[env(safe-area-inset-bottom)] md:hidden">
        {primary.map((r) => (
          <NavLink key={r.id} to={r.path} end={r.path === '/'} className={tab}>
            <RoomIcon name={r.icon} size={22} />
            {r.label.split(' ')[0]}
          </NavLink>
        ))}
        <button className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs text-muted" onClick={() => open('navMore')}>
          <RoomIcon name="Menu" size={22} />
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
                <RoomIcon name={r.icon} className="text-accent" />
                {r.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}
