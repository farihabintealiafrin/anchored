import { Route, Routes, Navigate } from 'react-router-dom';
import AppShell from './components/shell/AppShell.jsx';
import Home from './rooms/home/Home.jsx';
import Settings from './rooms/settings/Settings.jsx';
import RoomPlaceholder from './rooms/placeholder/RoomPlaceholder.jsx';
import { ROOMS } from './config/rooms.js';

// One route per room, so links and the back button work.
const BUILT = { home: Home, settings: Settings };

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        {ROOMS.map((room) => {
          const Page = BUILT[room.id];
          const element = Page ? <Page /> : <RoomPlaceholder room={room} />;
          return room.path === '/' ? <Route key={room.id} index element={element} /> : <Route key={room.id} path={`${room.path.slice(1)}/*`} element={element} />;
        })}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
