import { useMemo } from 'react';
import { format } from 'date-fns';
import { useSettings } from '../../store/hooks.js';
import { useCollections, useToday, useTodayMode } from '../../store/useDerived.js';
import { useNow } from '../../hooks/useNow.js';
import { prayerTimesFor } from '../../lib/prayerTimes.js';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { headingText } from '../../lib/titleCase.js';
import { FoldHeading } from '../../components/ui/Fold.jsx';
import { VERIFY_NOTE } from '../../data/seed/duas.js';

/** Everything the Faith room reads, in one place. */
export function useFaith() {
  const settings = useSettings();
  const collections = useCollections();
  const today = useToday();
  const now = useNow();
  const mode = useTodayMode();
  const times = useMemo(() => {
    try {
      return prayerTimesFor(now, settings.prayer);
    } catch {
      return null;
    }
  }, [settings.prayer, today]); // eslint-disable-line react-hooks/exhaustive-deps
  return { settings, collections, today, now, mode, times, offset: settings.hijriOffset || 0, excused: !!mode?.hidePrayers };
}

export const timeOf = (d) => (d ? format(d, 'h:mm a') : '');

/** A link that always opens in a new tab, so her Quran.com sign-in stays where it is. */
export function OutLink({ href, className = '', children, ...rest }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} {...rest}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** A card's heading that folds the rest of the card away (see mind/shared SectionTitle). */
export function SectionTitle({ icon, children, sub, fold = true, summary, foldName, action }) {
  if (fold)
    return (
      <FoldHeading name={foldName} icon={icon} sub={sub} summary={summary} action={action}>
        {children}
      </FoldHeading>
    );
  return (
    <div className="mb-3">
      <h2 className="flex items-center gap-2 font-heading text-2xl">
        {icon && <Icon name={icon} size={20} className="text-accent" />}
        {headingText(children)}
      </h2>
      {sub && <p className="text-sm text-muted">{sub}</p>}
    </div>
  );
}

export function Verify({ source }) {
  return <p className="text-xs text-muted">{[source, VERIFY_NOTE].filter(Boolean).join(' · ')}</p>;
}

export function Arabic({ children, className = 'text-2xl' }) {
  if (!children) return null;
  return (
    <p className={`font-arabic leading-loose ${className}`} lang="ar" dir="rtl">
      {children}
    </p>
  );
}

export const chipClass = (on) =>
  `min-h-11 shrink-0 rounded-full px-4 text-sm transition ${on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink hover:bg-line'}`;
