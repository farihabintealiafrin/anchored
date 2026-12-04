import { useState } from 'react';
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
        {peeking && (
          <Button variant="soft" onClick={() => setPeekedOn(null)}>
            <Icon name="MoonStar" /> Back to the evening view
          </Button>
        )}
      </div>
      <DayModeSwitcher />
      {mode?.floorsOn && <NoteFromPastMe />}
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
