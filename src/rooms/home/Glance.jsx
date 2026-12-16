import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useCollections, useToday } from '../../store/useDerived.js';
import { useSettings } from '../../store/hooks.js';
import { homeInsights } from '../../store/selectors/insights.js';
import { onThisDay } from '../../store/selectors/reviews.js';
import { money } from '../../store/selectors/body.js';
import { countdownText } from '../../store/selectors/mind.js';

function Tile({ to, icon, label, value, sub }) {
  return (
    <li className="min-w-0">
      <Link to={to} className="flex h-full min-h-11 items-start gap-3 rounded-2xl bg-surface-2 p-3 transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_12%,var(--surface-2))]">
        <Icon name={icon} size={20} className="mt-0.5 shrink-0 text-accent" />
        <span className="min-w-0 flex-1">
          <span className="block text-xs uppercase tracking-widest text-muted">{label}</span>
          <span className="block font-heading text-xl leading-snug break-words">{value}</span>
          {sub && <span className="block text-xs text-muted">{sub}</span>}
        </span>
      </Link>
    </li>
  );
}

function Stat({ value, label }) {
  return (
    <li className="rounded-2xl bg-surface-2 p-3 text-center">
      <span className="block font-heading text-2xl">{value}</span>
      <span className="block text-xs text-muted">{label}</span>
    </li>
  );
}

const SOURCE_LABEL = { archiveEntry: 'Journal archive', letter: 'Letter', takeaway: 'Takeaway', goalChangeLog: 'What changed', reflection: 'Reflection', wellbeingEntry: 'Well-being' };
const SOURCE_PATH = { archiveEntry: '/heart/archive', letter: '/heart', takeaway: '/goals', goalChangeLog: '/goals', reflection: '/heart/reflections', wellbeingEntry: '/heart/wellbeing' };

/** Today across every room, this week so far, and what the data gently suggests. */
export default function Glance() {
  const collections = useCollections();
  const today = useToday();
  const settings = useSettings();
  const { today: t, week: w, curiosities, habitLinks } = useMemo(() => homeInsights(collections, today, settings), [collections, today, settings]);
  const memories = useMemo(() => onThisDay(collections, today).slice(0, 3), [collections, today]);
  const sym = settings.currencySymbol || '৳';

  const tiles = [];
  tiles.push({
    to: '/goals/habits',
    icon: 'SquareCheck',
    label: 'Habits today',
    value: t.habits.total ? `${t.habits.done} of ${t.habits.total}` : 'None set for today',
    sub: t.habits.floor ? `${t.habits.floor} at the 2-minute floor, and that counts` : t.habits.total && t.habits.done === t.habits.total ? 'All of them. Lovely.' : null,
  });
  if (!t.mode?.hidePrayers) tiles.push({ to: '/faith', icon: 'Moon', label: 'Prayers', value: `${t.prayers.done} of ${t.prayers.total}`, sub: t.prayers.done ? 'checked in today' : 'Whenever you are ready' });
  else tiles.push({ to: '/faith', icon: 'Moon', label: 'Prayers', value: 'Resting', sub: 'Period Mode. Rest is part of the rhythm.' });
  if (t.deadlines[0]) tiles.push({ to: '/calendar', icon: 'CalendarDays', label: 'Coming up', value: t.deadlines[0].title, sub: `${countdownText(t.deadlines[0].days)}${t.deadlines.length > 1 ? ` · and ${t.deadlines.length - 1} more` : ''}` });
  if (t.dare) tiles.push({ to: '/courage', icon: 'Flame', label: 'Brave thing in progress', value: t.dare.text || 'A dare', sub: 'Whatever happens, trying counts.' });
  if (t.decisionsDue) tiles.push({ to: '/courage/decisions', icon: 'Scale', label: 'Look back', value: `${t.decisionsDue} decision${t.decisionsDue === 1 ? '' : 's'} ready to review`, sub: 'How did it turn out?' });
  if (t.phase) tiles.push({ to: '/body/cycle', icon: 'CalendarHeart', label: 'Cycle', value: `${t.phase} phase`, sub: 'An estimate. Be kind to your body.' });
  if (t.protein != null || t.steps != null) {
    const parts = [t.protein != null ? `${t.protein} g protein` : null, t.steps != null ? `${t.steps.toLocaleString('en-IN')} steps` : null].filter(Boolean);
    tiles.push({ to: '/body', icon: 'Activity', label: 'Body today', value: parts.join(' · '), sub: [t.proteinMin && t.protein != null ? `aiming for ${t.proteinMin} g` : null, t.stepGoal && t.steps != null ? `${t.stepGoal.toLocaleString('en-IN')} steps` : null].filter(Boolean).join(', ') || null });
  }
  if (t.money.income || t.money.spent) tiles.push({ to: '/body/money', icon: 'Wallet', label: 'This month', value: `${money(Math.max(0, t.money.remaining), sym)} left`, sub: `${money(t.money.spent, sym)} spent so far` });
  if (t.savings) tiles.push({ to: '/body/money', icon: 'PiggyBank', label: 'Saving for', value: t.savings.name || 'A goal', sub: `${t.savings.pct}% of the way` });
  if (t.book) tiles.push({ to: '/mind/books', icon: 'BookOpen', label: 'Reading', value: t.book.title || 'A book', sub: `${t.book.pct}% through` });
  if (t.course) tiles.push({ to: '/mind/courses', icon: 'GraduationCap', label: 'Course', value: t.course.title || 'A course', sub: `${t.course.pct}% of modules done` });
  if (t.writeTo) tiles.push({ to: '/heart', icon: 'MailOpen', label: 'Someone to write to', value: t.writeTo.person.name || 'Someone dear', sub: t.writeTo.last ? `Last letter ${format(parseISO(t.writeTo.last), 'd MMM yyyy')}` : 'You haven’t written to them here yet' });

  const notes = [...curiosities.map((c) => c.text), ...habitLinks.map((h) => h.text)];

  return (
    <>
      <Card>
        <h2 className="flex flex-wrap items-center gap-2 font-heading text-2xl">
          <Icon name="Compass" size={20} className="text-accent" />
          Today, across your rooms
          {t.mode && <span className="text-sm font-normal text-muted">· {t.mode.icon} {t.mode.name}</span>}
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {tiles.map((tile) => (
            <Tile key={tile.label} {...tile} />
          ))}
        </ul>
      </Card>
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <Card>
          <h2 className="flex items-center gap-2 font-heading text-2xl">
            <Icon name="Leaf" size={20} className="text-accent" />
            This week so far
          </h2>
          <p className="text-sm text-muted">Since Monday, {format(parseISO(w.from), 'd MMM')}.</p>
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat value={w.habitPct == null ? '–' : `${w.habitPct}%`} label="of habits" />
            <Stat value={w.workouts} label={w.workouts === 1 ? 'workout' : 'workouts'} />
            <Stat value={w.brave} label={w.brave === 1 ? 'brave thing' : 'brave things'} />
            <Stat value={w.goodThings} label={w.goodThings === 1 ? 'good thing' : 'good things'} />
            <Stat value={w.pagesRead + w.quranPages} label="pages read" />
            <Stat value={money(w.spent, sym)} label="spent" />
          </ul>
        </Card>
        <Card>
          <h2 className="flex items-center gap-2 font-heading text-2xl">
            <Icon name="Lightbulb" size={20} className="text-accent" />
            Little things I’ve noticed
          </h2>
          {notes.length ? (
            <ul className="mt-3 flex flex-col gap-2">
              {notes.slice(0, 5).map((n) => (
                <li key={n} className="rounded-2xl bg-surface-2 p-3 text-sm">
                  {n}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">Patterns show up here after a few weeks of logging mood, energy, sleep and habits. No rush; they will come.</p>
          )}
          {notes.length > 0 && <p className="mt-2 text-xs text-muted">Curiosities, not verdicts. Every day is allowed to be different.</p>}
        </Card>
      </div>
      {memories.length > 0 && (
        <Card>
          <h2 className="flex items-center gap-2 font-heading text-2xl">
            <Icon name="History" size={20} className="text-accent" />
            On this day
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {memories.map((m) => (
              <li key={`${m.collection}:${m.id}`}>
                <Link to={SOURCE_PATH[m.collection] || '/'} className="block min-h-11 rounded-2xl bg-surface-2 p-3 text-sm">
                  <span className="block text-xs uppercase tracking-widest text-muted">
                    {format(parseISO(m.date), 'd MMM yyyy')} · {SOURCE_LABEL[m.collection]}
                  </span>
                  <span className="line-clamp-2">{m.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
