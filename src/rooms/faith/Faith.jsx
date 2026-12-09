import { Routes, Route, Link } from 'react-router-dom';
import Tabs from '../../components/ui/Tabs.jsx';
import Card from '../../components/ui/Card.jsx';
import { RoomHeading, Icon } from '../../components/ui/RoomIcon.jsx';
import { hijriLabel } from '../../lib/hijri.js';
import { sunnahFor, quranTotals } from '../../store/selectors/faith.js';
import { QuranPortal, QuranBookmark } from './QuranPortal.jsx';
import QuranLog from './QuranLog.jsx';
import Prayers, { PrayerCheckIns } from './Prayers.jsx';
import DuaBank, { DuaOfTheDayCard } from './DuaBank.jsx';
import Dhikr from './Dhikr.jsx';
import Fasting, { RamadanCard, toggleFast } from './Fasting.jsx';
import Reflections from './Reflections.jsx';
import FridayCard from './Friday.jsx';
import Memorise, { HifzToday } from './Memorise.jsx';
import Button from '../../components/ui/Button.jsx';
import { useFaith, SectionTitle } from './shared.jsx';

const TABS = [
  { to: '/faith', label: 'Today', end: true },
  { to: '/faith/quran', label: 'Quran' },
  { to: '/faith/prayers', label: 'Prayers' },
  { to: '/faith/memorise', label: 'Memorise' },
  { to: '/faith/duas', label: "Du'as" },
  { to: '/faith/dhikr', label: 'Dhikr' },
  { to: '/faith/fasting', label: 'Fasting' },
  { to: '/faith/reflections', label: 'Reflections' },
];

function Overview() {
  const { collections, today, offset, settings } = useFaith();
  const sunnah = sunnahFor(today, offset, settings.ramadanMode);
  const fasting = !!Object.values(collections.fastLog || {}).find((f) => f.date === today && !f.deletedAt);
  const quran = quranTotals(collections, today);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <QuranPortal />
        <QuranBookmark />
      </div>
      <FridayCard />
      <RamadanCard />
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Card>
          <SectionTitle icon="Clock">Prayers today</SectionTitle>
          <PrayerCheckIns compact />
        </Card>
        <div className="flex flex-col gap-4">
          <Card>
            <SectionTitle icon="BookOpen">Quran</SectionTitle>
            <p className="text-sm">{quran.readToday ? 'You have read today. Alhamdulillah.' : 'Not yet today. Three ayahs is enough to begin.'}</p>
            <p className="text-sm text-muted">{quran.pagesThisWeek} pages this week</p>
            <Link to="/faith/quran" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-semibold hover:bg-line">
              <Icon name="PencilLine" size={16} /> Log a reading
            </Link>
          </Card>
          {(sunnah.sunnah || sunnah.ramadan || fasting) && (
            <Card>
              <SectionTitle icon="Moon">{sunnah.labels.join(' · ') || 'Fasting'}</SectionTitle>
              <Button variant={fasting ? 'primary' : 'soft'} aria-pressed={fasting} onClick={() => toggleFast(collections, today, settings)}>
                <Icon name={fasting ? 'Check' : 'Plus'} size={16} /> {fasting ? "I'm fasting today" : 'Mark today as a fast'}
              </Button>
            </Card>
          )}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <HifzToday compact />
        <DuaOfTheDayCard />
      </div>
    </div>
  );
}

export default function Faith() {
  const { now, offset } = useFaith();
  return (
    <div className="flex flex-col gap-4">
      <div>
        <RoomHeading icon="Moon">Faith</RoomHeading>
        <p className="mt-1 text-sm text-[color:var(--shell-muted)]">{hijriLabel(now, offset)}</p>
      </div>
      <Tabs tabs={TABS} />
      <Routes>
        <Route index element={<Overview />} />
        <Route path="quran" element={<QuranLog />} />
        <Route path="prayers" element={<Prayers />} />
        <Route path="memorise" element={<Memorise />} />
        <Route path="duas" element={<DuaBank />} />
        <Route path="dhikr" element={<Dhikr />} />
        <Route path="fasting" element={<Fasting />} />
        <Route path="reflections" element={<Reflections />} />
      </Routes>
    </div>
  );
}
