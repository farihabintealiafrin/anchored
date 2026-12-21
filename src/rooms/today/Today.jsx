import { FoldHeading } from '../../components/ui/Fold.jsx';
import { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import Tabs from '../../components/ui/Tabs.jsx';
import { RoomHeading } from '../../components/ui/RoomIcon.jsx';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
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
import EveningView from './EveningView.jsx';
import NoteFromPastMe from './NoteFromPastMe.jsx';
import { useTodayMode, useClockOut } from '../../store/useDerived.js';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useUi } from '../../components/shell/uiStore.js';
import { WeekPlanCard } from '../mind/PlanTools.jsx';
import { PlanTomorrow, FocusStrip } from './PlanAhead.jsx';
import ReactionCheckIn from '../heart/ReactionCheckIn.jsx';
import { useNow } from '../../hooks/useNow.js';
import { LowBatteryToggle, LowBatteryView, useLowBattery } from './LowBattery.jsx';

const TABS = [
  { to: '/today', label: 'My day', end: true },
  { to: '/today/focus', label: 'Priorities & rewards' },
];

/** Everything for the day itself. */
/** Opens the Sanctuary straight on Pause & Redirect, for the moment before numbing out. */
function PauseButton() {
  return (
    <button type="button" onClick={() => useUi.getState().open('calm', 'pause')} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm text-ink">
      <Icon name="Hand" size={18} /> Pause &amp; redirect
    </button>
  );
}

function MyDay() {
  const mode = useTodayMode();
  const evening = useNow().getHours() >= 17;
  if (useLowBattery()) return <LowBatteryView />;
  return (
    <div className="flex flex-col gap-5">
      <DayModeSwitcher />
      {mode?.floorsOn && <NoteFromPastMe />}
      <CheckInStrip />
      <FocusStrip />
      <div className="grid gap-5 md:grid-cols-2">
        <TopThree />
        <Card>
          <FoldHeading wrapClass="">Today's habits</FoldHeading>
          <p className="mb-3 text-sm text-muted">Tap to tick. Hold for the floor version. Both count.</p>
          <HabitChecklist />
        </Card>
      </div>
      {evening && <PlanTomorrow />}
      <PlanBoard />
      <WeekPlanCard compact />
      <FocusCard />
      <FaithStrip />
      <ReactionCheckIn />
      <OneGoodThing />
    </div>
  );
}

/** The Eisenhower matrix and temptation bundling, side by side with a focus timer. */
function Priorities() {
  if (useLowBattery()) {
    return (
      <Card>
        <h2 className="font-heading text-2xl">Folded Away for Today</h2>
        <p className="text-sm text-muted">Low-Battery is on, so the boards are resting too. They'll be here tomorrow, just as you left them.</p>
      </Card>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <Eisenhower />
      <div className="grid gap-5 md:grid-cols-2">
        <TemptationBundle />
        <FocusCard />
      </div>
    </div>
  );
}

export default function Today() {
  const mode = useTodayMode();
  const { evening, nightKey } = useClockOut();
  const [peekedOn, setPeekedOn] = useState(null);
  const peeking = peekedOn === nightKey;

  if (evening && !peeking) {
    return (
      <div className="flex flex-col gap-5">
        <RoomHeading icon="Moon">This evening</RoomHeading>
        <EveningView onPeek={() => setPeekedOn(nightKey)} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <RoomHeading icon="Sun">Today</RoomHeading>
          <p className="text-[color:var(--shell-muted)]">{mode ? `${mode.icon} ${mode.name}` : 'Choose how today feels, and the day will shape itself around it.'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <LowBatteryToggle />
          <PauseButton />
        </div>
        {peeking && (
          <Button variant="soft" onClick={() => setPeekedOn(null)}>
            <Icon name="MoonStar" /> Back to the evening view
          </Button>
        )}
      </div>
      <Tabs tabs={TABS} />
      <Routes>
        <Route index element={<MyDay />} />
        <Route path="focus" element={<Priorities />} />
      </Routes>
    </div>
  );
}
