import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { useList } from '../../store/hooks.js';
import { PRAYERS, PRAYER_STATUSES, prayersOn } from '../../store/selectors/faith.js';
import { duaOfTheDay, DUAS } from '../../data/seed/duas.js';
import { fromKey, shiftKey, rangeKeys } from '../../lib/days.js';
import { useFaith, SectionTitle, timeOf, Arabic, Verify, chipClass } from './shared.jsx';

export function checkInPrayer(date, prayer, status) {
  useStore.getState().upsertKeyed('prayerLog', `${date}:${prayer}`, { date, prayer, status });
}

const DHIKR_PROMPTS = ['SubhanAllah', 'Alhamdulillah', 'Allahu akbar', 'Astaghfirullah', "Allahumma salli 'ala Muhammad"];

/** Period Mode: no check-ins at all, no streak effect, just closeness. */
export function Excused() {
  const bank = useList('dua', 'order').filter((d) => !d.long);
  const dua = duaOfTheDay(new Date(), bank.length ? bank : DUAS.filter((d) => !d.long));
  return (
    <div className="flex flex-col gap-3">
      <p className="font-heading text-2xl">You are excused, and still loved. Stay close through dhikr and du'a.</p>
      {dua && (
        <div className="rounded-2xl bg-surface-2 p-4">
          <p className="text-xs uppercase tracking-widest text-muted">A du'a to hold today</p>
          <Arabic className="text-xl">{dua.arabic}</Arabic>
          <p className="text-sm italic">{dua.transliteration}</p>
          <p className="text-sm">{dua.meaning}</p>
          <Verify source={dua.source} />
        </div>
      )}
      <div>
        <p className="text-sm font-semibold">Gentle dhikr, whenever you like</p>
        <ul className="mt-1 flex flex-wrap gap-2 text-sm">
          {DHIKR_PROMPTS.map((d) => (
            <li key={d} className="rounded-full bg-surface-2 px-3 py-1.5">
              {d}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to="/faith/dhikr" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-accent-ink">
          <Icon name="Sparkles" size={16} /> Open the dhikr counter
        </Link>
        <Link to="/faith/duas" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-5 font-semibold text-ink hover:bg-line">
          <Icon name="HandHeart" size={16} /> Du'a bank
        </Link>
      </div>
    </div>
  );
}

/** Today's five prayers with their times and on time · late · qada check-ins. */
export function PrayerCheckIns({ compact = false }) {
  const { collections, today, now, times, excused, settings } = useFaith();
  const done = useMemo(() => prayersOn(collections, today), [collections, today]);
  if (excused) return <Excused />;

  return (
    <div>
      {!compact && <p className="mb-2 text-sm text-muted">{settings.prayer.city} · {settings.prayer.method} method · {settings.prayer.madhab} Asr</p>}
      <ul className="flex flex-col gap-2">
        {PRAYERS.map((p) => {
          const at = times?.[p.key];
          const status = done[p.key];
          const upcoming = at && at > now;
          return (
            <li key={p.key} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-surface-2 px-3 py-2">
              <span className="flex min-w-28 items-center gap-2">
                <Icon name={p.key === 'fajr' ? 'Sunrise' : p.key === 'maghrib' ? 'Sunset' : p.key === 'isha' ? 'MoonStar' : 'Sun'} size={16} className="text-accent" />
                <span className="font-semibold">{p.name}</span>
              </span>
              <span className="w-20 text-sm text-muted">{timeOf(at)}</span>
              <span role="group" aria-label={`${p.name} check-in`} className="ml-auto flex gap-1">
                {upcoming && !status ? (
                  <span className="px-2 text-sm text-muted">Not yet</span>
                ) : (
                  PRAYER_STATUSES.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      aria-pressed={status === s.value}
                      onClick={() => checkInPrayer(today, p.key, status === s.value ? null : s.value)}
                      className={`${chipClass(status === s.value)} px-3`}
                    >
                      {s.label}
                    </button>
                  ))
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The last seven days, gently: a filled dot for each prayer she checked in. Excused days say so. */
function Week() {
  const { collections, today } = useFaith();
  const modes = useList('dayModeTemplate');
  const logs = useList('dayLog');
  const days = rangeKeys(shiftKey(today, -6), today);
  const excusedOn = (d) => {
    const key = logs.find((l) => l.date === d)?.mode;
    return !!modes.find((m) => m.key === key)?.hidePrayers;
  };
  return (
    <ul className="grid grid-cols-7 gap-1 text-center text-xs">
      {days.map((d) => {
        const st = prayersOn(collections, d);
        const n = Object.keys(st).length;
        const ex = excusedOn(d);
        return (
          <li key={d} className="flex flex-col items-center gap-1 rounded-xl bg-surface-2 py-2" aria-label={`${format(fromKey(d), 'EEEE')}: ${ex ? 'excused' : `${n} of 5 checked in`}`}>
            <span className="text-muted">{format(fromKey(d), 'EEE')}</span>
            {ex ? (
              <Icon name="Heart" size={14} className="text-accent" />
            ) : (
              <span className="flex flex-wrap justify-center gap-0.5" aria-hidden="true">
                {PRAYERS.map((p) => (
                  <span key={p.key} className={`h-1.5 w-1.5 rounded-full ${st[p.key] ? 'bg-accent' : 'bg-line'}`} />
                ))}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function Prayers() {
  const { excused } = useFaith();
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <SectionTitle icon="Clock" sub="Worked out on your device. Change the city or method in Settings.">
          Today's prayers
        </SectionTitle>
        <PrayerCheckIns />
      </Card>
      {!excused && (
        <Card>
          <SectionTitle icon="CalendarDays" sub="Each dot is a prayer you checked in. A heart is an excused day, and never counts against you.">
            This week
          </SectionTitle>
          <Week />
        </Card>
      )}
    </div>
  );
}
