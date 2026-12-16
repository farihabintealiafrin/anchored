import { lazy, Suspense } from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import AppShell from './components/shell/AppShell.jsx';
import Home from './rooms/home/Home.jsx';
import RoomPlaceholder from './rooms/placeholder/RoomPlaceholder.jsx';
import { ROOMS } from './config/rooms.js';

// Each room loads only when opened, so the app starts quickly on a phone.
const BUILT = {
  home: Home,
  today: lazy(() => import('./rooms/today/Today.jsx')),
  calendar: lazy(() => import('./rooms/calendar/Calendar.jsx')),
  goals: lazy(() => import('./rooms/goals/Goals.jsx')),
  faith: lazy(() => import('./rooms/faith/Faith.jsx')),
  mind: lazy(() => import('./rooms/mind/Mind.jsx')),
  courage: lazy(() => import('./rooms/courage/Courage.jsx')),
  body: lazy(() => import('./rooms/body/Body.jsx')),
  heart: lazy(() => import('./rooms/heart/Heart.jsx')),
  private: lazy(() => import('./rooms/private/PrivateJournal.jsx')),
  settings: lazy(() => import('./rooms/settings/Settings.jsx')),
};

const Loading = () => <p className="p-6 text-[color:var(--shell-muted)]">Opening gently…</p>;

// One route per room, so links and the back button work.
export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        {ROOMS.map((room) => {
          const Page = BUILT[room.id];
          const element = Page ? (
            <Suspense fallback={<Loading />}>
              <Page />
            </Suspense>
          ) : (
            <RoomPlaceholder room={room} />
          );
          return room.path === '/' ? <Route key={room.id} index element={element} /> : <Route key={room.id} path={`${room.path.slice(1)}/*`} element={element} />;
        })}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
