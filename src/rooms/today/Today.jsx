import Card from '../../components/ui/Card.jsx';
import DayModeSwitcher from './DayModeSwitcher.jsx';
import CheckInStrip from './CheckInStrip.jsx';
import TopThree from './TopThree.jsx';
import PlanBoard from './PlanBoard.jsx';
import Eisenhower from './Eisenhower.jsx';
import TemptationBundle from './TemptationBundle.jsx';
import FocusCard from './FocusCard.jsx';
import HabitChecklist from './HabitChecklist.jsx';
import FaithStrip from './FaithStrip.jsx';
import OneGoodThing from './OneGoodThing.jsx';
import { useTodayMode } from '../../store/useDerived.js';

export default function Today() {
  const mode = useTodayMode();
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-heading text-4xl text-[color:var(--shell-text)]">☀️ Today</h1>
        <p className="text-[color:var(--shell-muted)]">{mode ? `${mode.icon} ${mode.name}` : 'Choose how today feels, and the day will shape itself around it.'}</p>
      </div>
      <DayModeSwitcher />
      <CheckInStrip />
      <div className="grid gap-5 md:grid-cols-2">
        <TopThree />
        <Card>
          <h2 className="font-heading text-2xl">Today's habits</h2>
          <p className="mb-3 text-sm text-muted">Tap to tick. Hold for the floor version. Both count.</p>
          <HabitChecklist />
        </Card>
      </div>
      <PlanBoard />
      <Eisenhower />
      <div className="grid gap-5 md:grid-cols-2">
        <TemptationBundle />
        <FocusCard />
      </div>
      <FaithStrip />
      <OneGoodThing />
    </div>
  );
}
