import Card from '../../components/ui/Card.jsx';
import { RoomHeading } from '../../components/ui/RoomIcon.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { useList, useSettings } from '../../store/hooks.js';
import { useUi } from '../../components/shell/uiStore.js';
import { useStore } from '../../store/index.js';
import { TAGLINE } from '../../config/app.js';
import Glance from './Glance.jsx';
import { LowBatteryToggle, LowBatteryView, useLowBattery } from '../today/LowBattery.jsx';
import WeeklyReset from './WeeklyReset.jsx';
import MonthPlan from '../today/PlanAhead.jsx';
import ProofOfProgress from './ProofOfProgress.jsx';

/** The home summary: today across every room, this week, and gentle cross-room insights. */
export default function Home() {
  const settings = useSettings();
  const tasks = useList('task');
  const today = tasks.filter((t) => t.list === 'today' && !t.done);
  const parked = tasks.filter((t) => t.list === 'parking');
  const { open } = useUi();
  const { update, remove } = useStore.getState();
  const lowBattery = useLowBattery();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <RoomHeading icon="House">Home</RoomHeading>
        <p className="text-[color:var(--shell-muted)]">{TAGLINE}</p>
      </div>
      <LowBatteryToggle />
      {lowBattery && <LowBatteryView />}
      {lowBattery && <ProofOfProgress compact />}
      {!settings.name && (
        <Card>
          <p className="font-heading text-2xl">Welcome. This is your quiet place.</p>
          <p className="mt-1 text-muted">Add your name in Settings and the greeting will know you.</p>
        </Card>
      )}
      {!lowBattery && <Glance />}
      {!lowBattery && <WeeklyReset />}
      {!lowBattery && <MonthPlan />}
      {!lowBattery && (
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-heading text-2xl">For Today</h2>
          {today.length ? (
            <ul className="mt-3 flex flex-col gap-2">
              {today.map((t) => (
                <li key={t.id} className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-[var(--accent)]"
                    aria-label={`Done: ${t.title}`}
                    onChange={() => update('task', t.id, { done: true, doneAt: new Date().toISOString() })}
                  />
                  <span className="flex-1">{t.title}</span>
                  <button className="min-h-11 px-2 text-sm text-muted" onClick={() => remove('task', t.id, { label: 'Task removed' })}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nothing here yet." body="Want to write one small thing?">
              <Button variant="soft" onClick={() => open('capture', 'task')}>
                Add a task
              </Button>
            </EmptyState>
          )}
        </Card>
        <Card>
          <h2 className="font-heading text-2xl">Parking Lot</h2>
          {parked.length ? (
            <ul className="mt-3 flex list-disc flex-col gap-1 pl-5">
              {parked.map((t) => (
                <li key={t.id}>{t.title}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-muted">A place to set thoughts down so your mind can rest.</p>
          )}
        </Card>
      </div>
      )}
      {!lowBattery && <ProofOfProgress />}
    </div>
  );
}
