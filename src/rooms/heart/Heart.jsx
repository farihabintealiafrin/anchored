import { Routes, Route } from 'react-router-dom';
import Tabs from '../../components/ui/Tabs.jsx';
import { RoomHeading } from '../../components/ui/RoomIcon.jsx';
import Letters from './Letters.jsx';
import Wellbeing from './Wellbeing.jsx';
import Reflections from './Reflections.jsx';
import Archive from './Archive.jsx';

const TABS = [
  { to: '/heart', label: 'Letters', end: true },
  { to: '/heart/wellbeing', label: 'Well-being' },
  { to: '/heart/reflections', label: 'Reflections' },
  { to: '/heart/archive', label: 'Journal archive' },
];

export default function Heart() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <RoomHeading icon="Heart">Heart</RoomHeading>
      <Tabs tabs={TABS} />
      <Routes>
        <Route index element={<Letters />} />
        <Route path="wellbeing" element={<Wellbeing />} />
        <Route path="reflections" element={<Reflections />} />
        <Route path="archive" element={<Archive />} />
      </Routes>
    </div>
  );
}
