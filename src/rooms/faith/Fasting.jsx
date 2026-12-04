import { useMemo } from 'react';
import { format } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { hijriLabel, hijriDayMonth } from '../../lib/hijri.js';
import { fromKey, shiftKey } from '../../lib/days.js';
import { sunnahFor, fastTypeFor, upcomingSunnah, fastsIn, ramadanView, FAST_LABELS } from '../../store/selectors/faith.js';
import { useFaith, SectionTitle, timeOf } from './shared.jsx';

export function toggleFast(collections, date, settings) {
  const s = useStore.getState();
  const existing = Object.values(collections.fastLog || {}).find((f) => f.date === date && !f.deletedAt);
  if (existing) s.remove('fastLog', existing.id, { label: 'Fast unmarked' });
  else s.upsertKeyed('fastLog', date, { date, type: fastTypeFor(date, settings.hijriOffset, settings.ramadanMode), kept: true });
}

/** Ramadan mode: today's day, suhoor and iftar times, and the month's fasts. */
export function RamadanCard() {
  const { collections, today, offset, settings, times } = useFaith();
  const view = useMemo(() => ramadanView(collections, today, offset), [collections, today, offset]);
  const manual = settings.ramadanMode === 'on';
  if (!view && !manual) return null;
  return (
    <Card>
      <SectionTitle icon="MoonStar" sub={view ? `Day ${view.day} of Ramadan · ${view.kept} ${view.kept === 1 ? 'fast' : 'fasts'} kept so far` : 'Ramadan mode is on.'}>
        Ramadan Mubarak
      </SectionTitle>
      <div className="mb-3 flex flex-wrap gap-4 text-sm">
        <span className="flex items-center gap-2">
          <Icon name="Sunrise" size={16} className="text-accent" /> Suhoor ends at Fajr, {timeOf(times?.fajr)}
        </span>
        <span className="flex items-center gap-2">
          <Icon name="Sunset" size={16} className="text-accent" /> Iftar at Maghrib, {timeOf(times?.maghrib)}
        </span>
      </div>
      {view && (
        <ol className="grid grid-cols-10 gap-1" aria-label="Fasts this Ramadan">
          {view.cells.map((c) => (
            <li
              key={c.day}
              aria-label={`Day ${c.day}: ${c.kept ? 'fasted' : c.future ? 'still to come' : 'not marked'}`}
              className={`flex aspect-square items-center justify-center rounded-md text-xs ${c.kept ? 'bg-accent text-accent-ink' : c.future ? 'border border-dashed border-line text-muted' : 'bg-surface-2 text-muted'}`}
            >
              {c.day}
            </li>
          ))}
        </ol>
      )}
      <p className="mt-2 text-xs text-muted">Missed or excused days are between you and Allah. Make them up gently, when you can.</p>
    </Card>
  );
}

export default function Fasting() {
  const { collections, today, offset, settings } = useFaith();
  const todayInfo = sunnahFor(today, offset, settings.ramadanMode);
  const fastingToday = !!Object.values(collections.fastLog || {}).find((f) => f.date === today && !f.deletedAt);
  const upcoming = useMemo(() => upcomingSunnah(today, offset, 21, settings.ramadanMode), [today, offset, settings.ramadanMode]);
  const recent = useMemo(() => fastsIn(collections, shiftKey(today, -60), today).reverse(), [collections, today]);
  const monthStart = today.slice(0, 8) + '01';
  const thisMonth = recent.filter((f) => f.date >= monthStart).length;

  return (
    <div className="flex flex-col gap-4">
      <RamadanCard />
      <Card>
        <SectionTitle icon="Moon" sub={`${hijriLabel(fromKey(today), offset)} · ${todayInfo.labels.length ? todayInfo.labels.join(' · ') : 'No sunnah marker today'}`}>
          Today
        </SectionTitle>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant={fastingToday ? 'primary' : 'soft'} aria-pressed={fastingToday} onClick={() => toggleFast(collections, today, settings)}>
            {fastingToday ? <Icon name="Check" size={16} /> : <Icon name="Plus" size={16} />} {fastingToday ? "I'm fasting today" : 'Mark today as a fast'}
          </Button>
          <p className="text-sm text-muted">Choosing a fasting day mode on Today marks it for you, once.</p>
        </div>
      </Card>
      <Card>
        <SectionTitle icon="CalendarDays" sub="Mondays, Thursdays and the white days (13th, 14th and 15th of the Hijri month).">
          Coming up
        </SectionTitle>
        {!upcoming.length && <p className="text-sm text-muted">No sunnah markers in the next three weeks.</p>}
        <ul className="flex flex-col gap-2">
          {upcoming.slice(0, 8).map((d) => (
            <li key={d.date} className="flex flex-wrap items-center gap-x-3 rounded-2xl bg-surface-2 px-3 py-2 text-sm">
              <span className="w-28 font-semibold">{d.date === today ? 'Today' : format(fromKey(d.date), 'EEE d MMM')}</span>
              <span className="text-muted">{hijriDayMonth(fromKey(d.date), offset)}</span>
              <span className="ml-auto">{d.labels.join(' · ')}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <SectionTitle icon="Sparkles" sub={thisMonth ? `${thisMonth} ${thisMonth === 1 ? 'fast' : 'fasts'} this month. May each one be accepted.` : 'Every fast is a gift, not a test.'}>
          Your fasts
        </SectionTitle>
        {!recent.length && <p className="text-sm text-muted">Nothing here yet. When you fast, it will rest here.</p>}
        <ul className="flex flex-wrap gap-2">
          {recent.slice(0, 20).map((f) => (
            <li key={f.id} className="rounded-full bg-surface-2 px-3 py-1.5 text-sm">
              {format(fromKey(f.date), 'd MMM')} · {FAST_LABELS[f.type] || 'Voluntary'}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
