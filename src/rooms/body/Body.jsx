import { Routes, Route } from 'react-router-dom';
import Tabs from '../../components/ui/Tabs.jsx';
import { RoomHeading } from '../../components/ui/RoomIcon.jsx';
import Tracker from './Tracker.jsx';
import Cycle from './Cycle.jsx';
import Strength from './Strength.jsx';
import Meals from './Meals.jsx';
import Groceries from './Groceries.jsx';
import Money from './Money.jsx';
import Declutter from './Declutter.jsx';
import Make from './Make.jsx';

const TABS = [
  { to: '/body', label: 'Body', end: true },
  { to: '/body/cycle', label: 'Cycle' },
  { to: '/body/strength', label: 'Strength' },
  { to: '/body/meals', label: 'Meals' },
  { to: '/body/groceries', label: 'Groceries' },
  { to: '/body/money', label: 'Money' },
  { to: '/body/declutter', label: 'Declutter' },
  { to: '/body/make', label: 'Things to make' },
];

export default function Body() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <RoomHeading icon="Leaf">Body, Home & Money</RoomHeading>
      <Tabs tabs={TABS} />
      <Routes>
        <Route index element={<Tracker />} />
        <Route path="cycle" element={<Cycle />} />
        <Route path="strength" element={<Strength />} />
        <Route path="meals" element={<Meals />} />
        <Route path="groceries" element={<Groceries />} />
        <Route path="money" element={<Money />} />
        <Route path="declutter" element={<Declutter />} />
        <Route path="make" element={<Make />} />
      </Routes>
    </div>
  );
}
