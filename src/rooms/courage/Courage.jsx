import { Routes, Route } from 'react-router-dom';
import Tabs from '../../components/ui/Tabs.jsx';
import { RoomHeading } from '../../components/ui/RoomIcon.jsx';
import Dares from './Dares.jsx';
import DecisionDesk from './DecisionDesk.jsx';
import DecisionDetail from './DecisionDetail.jsx';
import Directions from './Directions.jsx';

const TABS = [
  { to: '/courage', label: 'Dare & Do', end: true },
  { to: '/courage/decisions', label: 'Decision Desk' },
  { to: '/courage/directions', label: 'Life directions' },
];

// Always Crimson & Gold: the room's fixedTheme in config/rooms.js.
export default function Courage() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <RoomHeading icon="Flame">Courage & Clarity</RoomHeading>
      <Tabs tabs={TABS} />
      <Routes>
        <Route index element={<Dares />} />
        <Route path="decisions" element={<DecisionDesk />} />
        <Route path="decisions/:id" element={<DecisionDetail />} />
        <Route path="directions" element={<Directions />} />
      </Routes>
    </div>
  );
}
