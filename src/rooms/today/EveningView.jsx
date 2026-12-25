import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import OneGoodThing from './OneGoodThing.jsx';
import DuaOfTheDay from './DuaOfTheDay.jsx';
import HabitChecklist from './HabitChecklist.jsx';
import KindnessChart from '../../components/calm/KindnessChart.jsx';
import { useUi } from '../../components/shell/uiStore.js';
import { useClockOut } from '../../store/useDerived.js';
import { CLOSING_LINE } from '../../components/shell/ShutdownRitual.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { PlanTomorrow } from './PlanAhead.jsx';

const EVENING_HABITS = ['reading', 'sleepOnTime'];

/** After clock-out: gratitude, a du'a, reading and sleep. Tasks stay tucked away unless she peeks. */
export default function EveningView({ onPeek }) {
  const { shutdownDone } = useClockOut();
  const open = useUi((s) => s.open);
  return (
    <div className="flex flex-col gap-5">
      <Card className="text-center">
        <Icon name="MoonStar" size={40} className="mx-auto text-accent" />
        <h2 className="font-heading text-3xl">{shutdownDone ? CLOSING_LINE : 'The workday is over, love.'}</h2>
        <p className="mt-1 text-muted">Your tasks are resting too. They'll be right here in the morning.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {!shutdownDone && <Button onClick={() => open('shutdown')}>Begin the shutdown ritual</Button>}
          <Button variant="soft" onClick={() => open('calm')}>
            <Icon name="Sprout" /> Calm Sanctuary
          </Button>
          <Button variant="quiet" onClick={onPeek}>
            Peek anyway
          </Button>
        </div>
      </Card>

      <PlanTomorrow />

      <OneGoodThing />

      <Card>
        <DuaOfTheDay />
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <h2 className="flex items-center gap-2 font-heading text-2xl"><Icon name="BookOpen" size={22} className="text-muted" /> A few pages</h2>
          <p className="mb-3 text-sm text-muted">One page of a good book is enough. Let the day go quiet.</p>
          <HabitChecklist filter={(h) => h.seedKey === EVENING_HABITS[0]} empty="No reading habit yet. You can add one in Goals & Habits whenever you like." />
        </Card>
        <Card>
          <h2 className="flex items-center gap-2 font-heading text-2xl"><Icon name="Bed" size={22} className="text-muted" /> Towards sleep</h2>
          <p className="mb-3 text-sm text-muted">Phone across the room, lights low, a glass of water nearby.</p>
          <HabitChecklist filter={(h) => h.seedKey === EVENING_HABITS[1]} empty="A sleep-on-time habit can live here, if you'd like one." />
        </Card>
      </div>

      <Card>
        <h2 className="font-heading text-2xl">Nights You Rested</h2>
        <KindnessChart />
      </Card>
    </div>
  );
}
