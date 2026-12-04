import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { isFridayWindow, fridayKeyFor, readKahf } from '../../store/selectors/faith.js';
import { quranComUrl } from '../../data/quran.js';
import { useFaith, SectionTitle, OutLink } from './shared.jsx';

/** Jumu'ah (from Thursday's Maghrib through Friday): Surah Al-Kahf and extra salawat. */
export function useFriday() {
  const { now, times, collections, today } = useFaith();
  const on = isFridayWindow(now, now.getDay() === 4 ? times?.maghrib : null);
  const fridayKey = fridayKeyFor(today);
  const kahf = useMemo(() => on && readKahf(collections, fridayKey), [on, collections, fridayKey]);
  return { on, kahf, today };
}

export default function FridayCard() {
  const { on, kahf, today } = useFriday();
  if (!on) return null;
  return (
    <Card>
      <SectionTitle icon="Sparkles" sub="A gentle reminder, never a checklist.">
        Jumu'ah Mubarak
      </SectionTitle>
      <ul className="flex flex-col gap-3">
        <li className="flex flex-wrap items-center gap-2">
          <span className="flex min-w-0 basis-full items-center gap-2 sm:basis-0 sm:flex-1">
            <Icon name="BookOpen" size={18} className="text-accent" /> Read Surah Al-Kahf, a little or all of it.
          </span>
          <OutLink href={quranComUrl(18)} className="inline-flex min-h-11 items-center gap-1 rounded-full bg-surface-2 px-4 text-sm font-semibold hover:bg-line">
            Open Al-Kahf <Icon name="ExternalLink" size={14} />
          </OutLink>
          {kahf ? (
            <span className="flex items-center gap-1 text-sm">
              <Icon name="Check" size={16} className="text-accent" /> Read. Alhamdulillah.
            </span>
          ) : (
            <Button variant="soft" onClick={() => useStore.getState().add('quranLog', { date: today, surah: 18, kahf: true })}>
              I read it
            </Button>
          )}
        </li>
        <li className="flex flex-wrap items-center gap-2">
          <span className="flex min-w-0 basis-full items-center gap-2 sm:basis-0 sm:flex-1">
            <Icon name="HandHeart" size={18} className="text-accent" /> Send extra salawat upon the Prophet ﷺ.
          </span>
          <Link to="/faith/dhikr?preset=salawat" className="inline-flex min-h-11 items-center gap-1 rounded-full bg-surface-2 px-4 text-sm font-semibold hover:bg-line">
            Count salawat
          </Link>
        </li>
      </ul>
    </Card>
  );
}
