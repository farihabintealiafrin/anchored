import { Routes, Route } from 'react-router-dom';
import Tabs from '../../components/ui/Tabs.jsx';
import { RoomHeading } from '../../components/ui/RoomIcon.jsx';
import GoalsBoard from './GoalsBoard.jsx';
import HabitsPage from './HabitsPage.jsx';
import HabitDeepDive from './HabitDeepDive.jsx';
import AtomicHabits from './AtomicHabits.jsx';
import Reviews from './Reviews.jsx';

const TABS = [
  { to: '/goals', label: 'Goals', end: true },
  { to: '/goals/habits', label: 'Habits' },
  { to: '/goals/deep-dive', label: 'Deep dive' },
  { to: '/goals/atomic', label: 'Atomic Habits' },
  { to: '/goals/reviews', label: 'Reviews' },
];

export default function Goals() {
  return (
    <div className="flex flex-col gap-4">
      <RoomHeading icon="Target">Goals, Habits & Reviews</RoomHeading>
      <Tabs tabs={TABS} />
      <Routes>
        <Route index element={<GoalsBoard />} />
        <Route path="habits" element={<HabitsPage />} />
        <Route path="deep-dive" element={<HabitDeepDive />} />
        <Route path="atomic" element={<AtomicHabits />} />
        <Route path="reviews" element={<Reviews />} />
      </Routes>
    </div>
  );
}
