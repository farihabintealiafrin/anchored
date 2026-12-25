import KindnessChart from '../../components/calm/KindnessChart.jsx';
import { FoldHeading } from '../../components/ui/Fold.jsx';
import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { useStore } from '../../store/index.js';
import { useList, useSettings } from '../../store/hooks.js';
import { useCollections, useToday } from '../../store/useDerived.js';
import { periodStats, yearPixels, onThisDay } from '../../store/selectors/reviews.js';
import { weekStartKey, shiftKey, fromKey, toKey } from '../../lib/days.js';
import { endOfMonth } from 'date-fns';
import { WEEKLY_PROMPTS } from '../../data/seed/reviewPrompts.js';
import { labelFor } from '../../store/schema.js';
import { Icon } from '../../components/ui/RoomIcon.jsx';

const MOOD_COLORS = ['#c9b6d9', '#a9bfd8', '#e8d9a8', '#a8d5b0', '#6fb38a'];
const moodWord = (m) => (m == null ? '—' : m.toFixed(1));

function StatsRow({ stats, currency }) {
  const items = [
    ['Habits', stats.habitPct == null ? '—' : `${stats.habitPct}%`],
    ['Mood', moodWord(stats.moodAvg)],
    ['Tasks done', stats.tasksDone],
    ['Focus', `${stats.focusMinutes} min`],
    ['Nights rested on time', stats.clockedOutOnTime],
    ['Spent', `${currency}${stats.spent.toLocaleString()}`],
  ];
  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
      {items.map(([k, v]) => (
        <div key={k} className="rounded-xl bg-surface-2 p-2">
          <p className="text-xs text-muted">{k}</p>
          <p className="font-semibold">{v}</p>
        </div>
      ))}
    </div>
  );
}

function WeeklyReview() {
  const today = useToday();
  const [week, setWeek] = useState(weekStartKey(today));
  const collections = useCollections();
  const { currencySymbol } = useSettings();
  const reviews = useList('weeklyReview');
  const saved = reviews.find((r) => r.weekStart === week) || {};
  const stats = useMemo(() => periodStats(collections, week, shiftKey(week, 6), today), [collections, week, today]);
  const letGo = useList('task').filter((t) => t.quadrant === 'letGo' && !t.done);
  const save = (patch) => useStore.getState().upsertKeyed('weeklyReview', week, { weekStart: week, ...saved, ...patch });
  const top = saved.nextTop3 || ['', '', ''];

  return (
    <Card>
      <FoldHeading
        wrapClass=""
        action={
        <div className="flex items-center gap-1">
          <Button variant="ghost" onClick={() => setWeek(shiftKey(week, -7))} aria-label="Previous week">
            ←
          </Button>
          <span className="text-sm">Week of {format(fromKey(week), 'd MMM yyyy')}</span>
          <Button variant="ghost" onClick={() => setWeek(shiftKey(week, 7))} aria-label="Next week" disabled={week >= weekStartKey(today)}>
            →
          </Button>
        </div>
        }
      >
        Weekly Review
      </FoldHeading>
      <p className="mb-3 text-sm text-muted">A gentle look back. The numbers fill themselves in.</p>
      <StatsRow stats={stats} currency={currencySymbol} />
      {stats.growthWins.length > 0 && (
        <p className="mt-3 text-sm">
          <Icon name="Sparkles" size={14} className="mr-1 text-accent" />Growth-Zone wins: {stats.growthWins.map((t) => t.title).join(' · ')}
        </p>
      )}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {WEEKLY_PROMPTS.map((p) => (
          <Field key={`${week}-${p.key}`} label={p.label}>
            {(id) => <textarea id={id} rows={3} className={inputClass} defaultValue={saved[p.key] || ''} onBlur={(e) => e.target.value !== (saved[p.key] || '') && save({ [p.key]: e.target.value })} />}
          </Field>
        ))}
      </div>
      {letGo.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-semibold">Eisenhower clean-up</p>
          <p className="text-sm text-muted">These sit in Let Go. Ready to release them?</p>
          <ul className="mt-1 flex flex-col gap-1">
            {letGo.map((t) => (
              <li key={t.id} className="flex items-center justify-between rounded-xl bg-surface-2 px-3">
                <span className="text-sm">{t.title}</span>
                <Button variant="quiet" onClick={() => useStore.getState().remove('task', t.id, { label: 'Let go' })}>
                  Let it go
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-4">
        <p className="text-sm font-semibold">Next week's Top 3</p>
        <div className="mt-1 grid gap-2 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <input
              key={`${week}-${i}`}
              className={inputClass}
              defaultValue={top[i]}
              aria-label={`Next week's top ${i + 1}`}
              onBlur={(e) => {
                const next = [...top];
                next[i] = e.target.value;
                save({ nextTop3: next });
              }}
            />
          ))}
        </div>
      </div>
    </Card>
  );
}

function MonthlyGrid() {
  const today = useToday();
  const year = Number(today.slice(0, 4));
  const collections = useCollections();
  const { currencySymbol } = useSettings();
  const reflections = useList('monthlyReflection');
  const months = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const m = `${year}-${String(i + 1).padStart(2, '0')}`;
        const from = `${m}-01`;
        const to = toKey(endOfMonth(fromKey(from)));
        return { m, from, future: from > today, stats: from > today ? null : periodStats(collections, from, to, today) };
      }),
    [collections, year, today]
  );
  const save = (m, patch) => {
    const cur = reflections.find((r) => r.month === m) || {};
    useStore.getState().upsertKeyed('monthlyReflection', m, { month: m, ...cur, ...patch });
  };
  return (
    <Card>
      <FoldHeading name="Monthly Reflection" wrapClass="">Monthly Reflection · {year}</FoldHeading>
      <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {months.map(({ m, future, stats }) => {
          const r = reflections.find((x) => x.month === m) || {};
          return (
            <div key={m} className={`rounded-xl p-3 ${future ? 'border border-dashed border-line' : 'bg-surface-2'}`}>
              <p className="font-heading text-xl">{format(fromKey(`${m}-01`), 'MMMM')}</p>
              {stats && (
                <p className="text-xs text-muted">
                  Habits {stats.habitPct ?? '—'}% · Goals {stats.goalAvg ?? '—'}% · Mood {moodWord(stats.moodAvg)} · Spent {currencySymbol}
                  {stats.spent.toLocaleString()}
                </p>
              )}
              {(r.goals || []).some((g) => String(g || '').trim()) && (
                <p className="mt-1 text-xs">
                  <span className="text-muted">Main goals: </span>
                  {r.goals.filter((g) => String(g || '').trim()).join(' · ')}
                </p>
              )}
              <textarea
                rows={2}
                className={`${inputClass} mt-2 text-sm`}
                placeholder="Highlights"
                defaultValue={r.highlights || ''}
                onBlur={(e) => e.target.value !== (r.highlights || '') && save(m, { highlights: e.target.value })}
                aria-label={`Highlights for ${m}`}
              />
              <input
                className={`${inputClass} mt-2 text-sm`}
                placeholder="One sentence to future me"
                defaultValue={r.toFuture || ''}
                onBlur={(e) => e.target.value !== (r.toFuture || '') && save(m, { toFuture: e.target.value })}
                aria-label={`A sentence to future me for ${m}`}
              />
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function YearInPixels() {
  const today = useToday();
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const collections = useCollections();
  const pixels = useMemo(() => yearPixels(collections, year), [collections, year]);
  const months = Array.from({ length: 12 }, (_, i) => pixels.filter((p) => Number(p.date.slice(5, 7)) === i + 1));
  return (
    <Card>
      <FoldHeading
        wrapClass=""
        action={
        <div className="flex items-center gap-1">
          <Button variant="ghost" onClick={() => setYear(year - 1)} aria-label="Previous year">
            ←
          </Button>
          <span>{year}</span>
          <Button variant="ghost" onClick={() => setYear(year + 1)} aria-label="Next year" disabled={year >= Number(today.slice(0, 4))}>
            →
          </Button>
        </div>
        }
      >
        Year in Pixels
      </FoldHeading>
      <div className="mt-3 overflow-x-auto">
        <div className="flex gap-1" role="img" aria-label={`Mood for each day of ${year}`}>
          {months.map((days, i) => (
            <div key={i} className="flex flex-col gap-1">
              <span className="text-center text-[10px] text-muted">{format(new Date(year, i, 1), 'MMM')[0]}</span>
              {days.map((p) => (
                <span key={p.date} title={`${p.date}: ${p.mood ?? 'no mood logged'}`} className="block h-3 w-3 rounded-sm" style={{ background: p.mood ? MOOD_COLORS[p.mood - 1] : 'var(--surface-2)' }} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
        {['Low', 'Unsettled', 'Okay', 'Good', 'Lovely'].map((w, i) => (
          <span key={w} className="flex items-center gap-1">
            <span className="inline-block h-3 w-3 rounded-sm" style={{ background: MOOD_COLORS[i] }} /> {w}
          </span>
        ))}
      </p>
    </Card>
  );
}

function OnThisDay() {
  const today = useToday();
  const collections = useCollections();
  const items = useMemo(() => onThisDay(collections, today), [collections, today]);
  return (
    <Card>
      <FoldHeading wrapClass="">On This Day</FoldHeading>
      {items.length ? (
        <ul className="mt-2 flex flex-col gap-2">
          {items.map((i) => (
            <li key={i.id} className="rounded-xl bg-surface-2 p-3 text-sm">
              <span className="text-xs text-muted">
                {i.date} · {labelFor(i.collection)}
              </span>
              <p>{i.text}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-muted">Nothing from this day in past years yet. One day, today will be a memory here.</p>
      )}
    </Card>
  );
}

export default function Reviews() {
  return (
    <div className="flex flex-col gap-5">
      <WeeklyReview />
      <Card>
        <h2 className="flex items-center gap-2 font-heading text-2xl"><Icon name="MoonStar" size={22} className="text-muted" /> Nights you rested</h2>
        <p className="mb-3 text-sm text-muted">A kindness metric: each bar is a week of letting yourself clock out.</p>
        <KindnessChart />
      </Card>
      <MonthlyGrid />
      <YearInPixels />
      <OnThisDay />
    </div>
  );
}
