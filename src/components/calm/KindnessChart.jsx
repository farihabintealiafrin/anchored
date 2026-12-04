import { useMemo } from 'react';
import { useCollections, useToday } from '../../store/useDerived.js';
import { useSettings } from '../../store/hooks.js';
import { weeklyClockOuts } from '../../store/selectors/calm.js';

/**
 * Nights she let herself rest on time, week by week. A kindness metric: it only ever counts
 * the nights she rested, never the ones she didn't.
 */
export default function KindnessChart({ weeks = 8 }) {
  const collections = useCollections();
  const today = useToday();
  const { clockOutTime } = useSettings();
  const data = useMemo(() => weeklyClockOuts(collections, today, weeks, clockOutTime), [collections, today, weeks, clockOutTime]);
  const thisWeek = data[data.length - 1];
  const any = data.some((w) => w.onTime || w.later);

  return (
    <figure>
      <figcaption className="mb-3 text-sm text-muted">
        {any
          ? `This week you let yourself rest on time ${thisWeek.onTime} ${thisWeek.onTime === 1 ? 'night' : 'nights'}. Every one is a gift to tomorrow-you.`
          : 'Each night you do the shutdown ritual, a little light appears here. Rest is part of the rhythm.'}
      </figcaption>
      <div className="flex h-36 items-end gap-2" role="img" aria-label={data.map((w) => `Week of ${w.label}: ${w.onTime} on time, ${w.later} a little later`).join('. ')}>
        {data.map((w) => (
          <div key={w.week} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-xs text-muted">{w.onTime || ''}</span>
            <div className="flex w-full max-w-10 flex-col justify-end overflow-hidden rounded-t-lg" style={{ height: `${((w.onTime + w.later) / 7) * 100}%` }}>
              {w.later > 0 && <div className="w-full bg-accent/35" style={{ flex: w.later }} />}
              {w.onTime > 0 && <div className="w-full bg-accent" style={{ flex: w.onTime }} />}
            </div>
            <span className="text-[11px] text-muted">{w.label}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 flex flex-wrap gap-4 text-xs text-muted">
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm bg-accent" aria-hidden="true" /> Rested on time
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm bg-accent/35" aria-hidden="true" /> Did the ritual, a little later
        </span>
      </p>
    </figure>
  );
}
