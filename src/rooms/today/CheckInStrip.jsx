import Card from '../../components/ui/Card.jsx';
import Choice from '../../components/ui/Choice.jsx';
import { useDayLog, setDay, useToday } from '../../store/useDerived.js';
import { useSettings } from '../../store/hooks.js';
import { Icon } from '../../components/ui/RoomIcon.jsx';

const MOODS = [['Frown', 'Low'], ['Annoyed', 'A bit low'], ['Meh', 'Okay'], ['Smile', 'Good'], ['Laugh', 'Bright']];

function Stepper({ label, value, onChange, step = 1, unit }) {
  const v = Number(value || 0);
  return (
    <div>
      <p className="mb-1 text-sm font-semibold">{label}</p>
      <div className="flex items-center gap-2">
        <button className="min-h-11 min-w-11 rounded-full bg-surface-2" onClick={() => onChange(Math.max(0, +(v - step).toFixed(1)))} aria-label={`Less ${label}`}>
          −
        </button>
        <span className="min-w-16 text-center tabular-nums" aria-live="polite">
          {value == null ? '—' : Number.isInteger(+value) ? value : (+value).toFixed(1)} {unit}
        </span>
        <button className="min-h-11 min-w-11 rounded-full bg-surface-2" onClick={() => onChange(+(v + step).toFixed(1))} aria-label={`More ${label}`}>
          +
        </button>
      </div>
    </div>
  );
}

export default function CheckInStrip() {
  const today = useToday();
  const log = useDayLog(today);
  const { stepGoal } = useSettings();
  const save = (patch) => setDay(today, patch);
  return (
    <Card>
      <h2 className="font-heading text-2xl">Check in</h2>
      <p className="mb-3 text-sm text-muted">Ten seconds. Tap what's true.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Choice label="Mood" options={MOODS.map(([icon, name], i) => ({ value: i + 1, name, label: <Icon name={icon} size={22} /> }))} value={log.mood} onChange={(v) => save({ mood: v })} />
        <Choice label="Energy" options={[1, 2, 3, 4, 5].map((n) => ({ value: n, name: `Energy ${n} of 5`, label: <span className="flex">{Array.from({ length: n }, (_, i) => <Icon key={i} name="Zap" size={14} />)}</span> }))} value={log.energy} onChange={(v) => save({ energy: v })} size="sm" />
        <Stepper label="Sleep" unit="h" step={0.5} value={log.sleep} onChange={(v) => save({ sleep: v })} />
        <Stepper label="Water" unit="glasses" value={log.water} onChange={(v) => save({ water: v })} />
        <div>
          <label className="mb-1 block text-sm font-semibold" htmlFor="steps">
            Steps <span className="font-normal text-muted">(goal {stepGoal.toLocaleString()})</span>
          </label>
          <input
            id="steps"
            inputMode="numeric"
            className="min-h-11 w-40 rounded-xl border border-line bg-surface-2 px-3"
            value={log.steps ?? ''}
            onChange={(e) => save({ steps: e.target.value === '' ? null : Number(e.target.value.replace(/\D/g, '')) })}
          />
        </div>
      </div>
    </Card>
  );
}
