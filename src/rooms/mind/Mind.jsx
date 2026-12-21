import { Routes, Route } from 'react-router-dom';
import Tabs from '../../components/ui/Tabs.jsx';
import { RoomHeading } from '../../components/ui/RoomIcon.jsx';
import Prep from './Prep.jsx';
import Pipeline from './Pipeline.jsx';
import Compass from './Compass.jsx';
import Courses from './Courses.jsx';
import Debates from './Debates.jsx';
import Bookshelf from './Bookshelf.jsx';
import News from './News.jsx';
import Mentors from './Mentors.jsx';
import Opportunities from './Opportunities.jsx';
import Research from './Research.jsx';

const TABS = [
  { to: '/mind', label: 'Prep & tests', end: true },
  { to: '/mind/opportunities', label: 'Opportunities' },
  { to: '/mind/applications', label: 'Applications' },
  { to: '/mind/compass', label: "Master's Compass" },
  { to: '/mind/mentors', label: 'Mentors' },
  { to: '/mind/research', label: 'Research' },
  { to: '/mind/courses', label: 'Courses' },
  { to: '/mind/ideas', label: 'Debates & ideas' },
  { to: '/mind/books', label: 'Bookshelf' },
  { to: '/mind/news', label: 'News' },
];

export default function Mind() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <RoomHeading icon="BookOpen">Mind & Learning</RoomHeading>
      <Tabs tabs={TABS} />
      <Routes>
        <Route index element={<Prep />} />
        <Route path="opportunities" element={<Opportunities />} />
        <Route path="applications" element={<Pipeline />} />
        <Route path="compass" element={<Compass />} />
        <Route path="mentors" element={<Mentors />} />
        <Route path="research" element={<Research />} />
        <Route path="courses" element={<Courses />} />
        <Route path="ideas" element={<Debates />} />
        <Route path="books" element={<Bookshelf />} />
        <Route path="news" element={<News />} />
      </Routes>
    </div>
  );
}
