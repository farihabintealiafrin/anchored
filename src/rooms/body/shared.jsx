import { Icon } from '../../components/ui/RoomIcon.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { useStore } from '../../store/index.js';

export const TOOLTIP = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' };

/** One body log per day. */
export const saveBody = (date, patch) => useStore.getState().upsertKeyed('bodyLog', date, { date, ...patch });

/** A number box that saves when she leaves it. Empty clears it. */
export function NumberBox({ id, label, value, unit, onSave, className = '!w-28' }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <span className="flex items-center gap-2">
        <input
          id={id}
          key={`${id}-${value ?? ''}`}
          inputMode="decimal"
          className={`${inputClass} ${className}`}
          defaultValue={value ?? ''}
          onBlur={(e) => {
            const raw = e.target.value.replace(/[^\d.]/g, '');
            const v = raw === '' ? '' : Number(raw);
            if (v !== (value ?? '')) onSave(v);
          }}
        />
        {unit && <span className="text-sm text-muted">{unit}</span>}
      </span>
    </div>
  );
}

/** A soft on/off pill for yes/no logs. */
export function Toggle({ on, label, onChange }) {
  return (
    <button type="button" aria-pressed={!!on} onClick={() => onChange(!on)} className={`min-h-11 rounded-full px-4 text-sm transition ${on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink hover:bg-line'}`}>
      {label}
    </button>
  );
}

export function Meter({ value, label }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} />
    </div>
  );
}

/** Previous / this / next week, for meals and groceries. */
export function WeekPicker({ weekStart, setWeekStart, thisWeek, shift, label }) {
  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Week">
      <button type="button" aria-label="Previous week" onClick={() => setWeekStart(shift(weekStart, -7))} className="flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-surface-2">
        <ChevronIcon dir="left" />
      </button>
      <span className="min-w-32 text-center text-sm font-semibold">{label}</span>
      <button type="button" aria-label="Next week" onClick={() => setWeekStart(shift(weekStart, 7))} className="flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-surface-2">
        <ChevronIcon dir="right" />
      </button>
      {weekStart !== thisWeek && (
        <button type="button" onClick={() => setWeekStart(thisWeek)} className="min-h-11 rounded-full px-3 text-sm underline underline-offset-4">
          This week
        </button>
      )}
    </div>
  );
}

function ChevronIcon({ dir }) {
  return <Icon name={dir === 'left' ? 'ChevronLeft' : 'ChevronRight'} size={18} />;
}
