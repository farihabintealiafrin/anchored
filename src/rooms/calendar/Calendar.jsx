import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Icon, RoomHeading } from '../../components/ui/RoomIcon.jsx';
import { useCollections } from '../../store/useDerived.js';
import { useStore } from '../../store/index.js';
import { useNow } from '../../hooks/useNow.js';
import { dayKey } from '../../lib/dates.js';
import { fromKey, WEEKDAYS_SHORT } from '../../lib/days.js';
import { agenda, itemsByDay, monthGrid } from '../../store/selectors/calendar.js';
import EventEditor from './EventEditor.jsx';
import EventCard, { CategoryMark, CategoryLegend } from './EventCard.jsx';

const VIEW_KEY = 'anchored.calendarView';
const readView = () => {
  try {
    return localStorage.getItem(VIEW_KEY) === 'agenda' ? 'agenda' : 'month';
  } catch {
    return 'month';
  }
};

const shiftMonth = (month, n) => {
  const d = fromKey(`${month}-01`);
  d.setMonth(d.getMonth() + n);
  return format(d, 'yyyy-MM');
};

function ViewToggle({ view, setView }) {
  const opt = (id, label, icon) => (
    <button
      type="button"
      aria-pressed={view === id}
      onClick={() => setView(id)}
      className={`flex min-h-11 items-center gap-2 rounded-full px-4 text-sm transition ${view === id ? 'bg-surface font-semibold text-ink shadow-sm' : 'text-[color:var(--shell-text)] hover:bg-white/10'}`}
    >
      <Icon name={icon} size={16} /> {label}
    </button>
  );
  return (
    <div role="group" aria-label="Calendar view" className="flex gap-1">
      {opt('month', 'Month', 'CalendarDays')}
      {opt('agenda', 'Agenda', 'ListChecks')}
    </div>
  );
}

function DayPanel({ dayKeyValue, items, now, onAdd, onEdit }) {
  const label = format(fromKey(dayKeyValue), 'EEEE, d MMMM');
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="flex-1 font-heading text-2xl">{label}</h2>
        <Button variant="soft" onClick={() => onAdd(dayKeyValue)}>
          <Icon name="Plus" size={16} /> Add event
        </Button>
      </div>
      {items.length === 0 && <p className="text-muted">Nothing on this day yet. Want to add something?</p>}
      {items.map((it) =>
        it.kind === 'event' ? (
          <EventCard key={it.id} event={it.event} now={now} onEdit={() => onEdit(it.event)} />
        ) : (
          <Link key={it.id} to={it.to} className="flex min-h-11 items-center gap-3 rounded-2xl bg-surface-2 px-3 py-2 hover:bg-line">
            <CategoryMark category={it.category} />
            <span className="flex-1">{it.title}</span>
            <span className="text-xs text-muted">from {it.from}</span>
            <Icon name="ChevronRight" size={16} className="text-muted" />
          </Link>
        ),
      )}
    </Card>
  );
}

function MonthView({ collections, now, selected, setSelected, onAdd, onEdit }) {
  const today = dayKey(now);
  const [month, setMonth] = useState(() => selected.slice(0, 7));
  const grid = useMemo(() => monthGrid(month, 0), [month]);
  const byDay = useMemo(() => itemsByDay(collections, grid[0].key, grid[41].key), [collections, grid]);
  const pick = (key) => {
    setSelected(key);
    if (!key.startsWith(month)) setMonth(key.slice(0, 7));
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card className="flex flex-col gap-3 p-3 md:p-5">
        <div className="flex items-center gap-1">
          <h2 className="flex-1 font-heading text-2xl" aria-live="polite">
            {format(fromKey(`${month}-01`), 'MMMM yyyy')}
          </h2>
          <button type="button" className="min-h-11 min-w-11 rounded-full hover:bg-surface-2" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>
            <Icon name="ChevronLeft" size={18} />
          </button>
          <Button variant="quiet" onClick={() => (setMonth(today.slice(0, 7)), setSelected(today))}>
            Today
          </Button>
          <button type="button" className="min-h-11 min-w-11 rounded-full hover:bg-surface-2" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}>
            <Icon name="ChevronRight" size={18} />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted" aria-hidden="true">
          {WEEKDAYS_SHORT.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {grid.map((c) => {
            const items = byDay[c.key] || [];
            const isSel = c.key === selected;
            const isToday = c.key === today;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => pick(c.key)}
                aria-pressed={isSel}
                aria-label={`${format(fromKey(c.key), 'd MMMM')}${isToday ? ', today' : ''}${items.length ? `, ${items.length} ${items.length === 1 ? 'thing' : 'things'}` : ''}`}
                className={`flex min-h-14 flex-col items-center gap-1 rounded-xl p-1 text-sm transition md:min-h-16 ${isSel ? 'bg-accent text-accent-ink' : 'hover:bg-surface-2'} ${c.inMonth || isSel ? '' : 'text-muted'}`}
              >
                <span className={`flex h-7 w-7 items-center justify-center rounded-full ${isToday && !isSel ? 'border border-accent font-semibold' : ''}`}>{c.day}</span>
                <span className="flex flex-wrap justify-center gap-0.5">
                  {items.slice(0, 3).map((it) => (
                    <CategoryMark key={it.id} category={it.category} small onAccent={isSel} />
                  ))}
                  {items.length > 3 && <span className="text-[10px] leading-none">+{items.length - 3}</span>}
                </span>
              </button>
            );
          })}
        </div>
        <CategoryLegend />
      </Card>
      <DayPanel dayKeyValue={selected} items={byDay[selected] || itemsByDay(collections, selected, selected)[selected] || []} now={now} onAdd={onAdd} onEdit={onEdit} />
    </div>
  );
}

function AgendaView({ collections, now, onAdd, onEdit }) {
  const { upcoming, past } = useMemo(() => agenda(collections, now), [collections, now]);
  const [showPast, setShowPast] = useState(false);
  // Group upcoming events by their countdown day so the list reads like a calm diary.
  const groups = [];
  for (const e of upcoming) {
    const label = e.date === dayKey(now) ? 'Today' : format(fromKey(e.date), 'EEEE, d MMMM');
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(e);
    else groups.push({ label, items: [e] });
  }
  return (
    <div className="flex flex-col gap-4">
      {upcoming.length === 0 ? (
        <EmptyState title="Nothing coming up." body="A clear calendar is a gift. Want to add a meeting or a date to remember?">
          <Button onClick={() => onAdd(dayKey(now))}>
            <Icon name="Plus" size={16} /> Add event
          </Button>
        </EmptyState>
      ) : (
        groups.map((g) => (
          <Card key={g.label} className="flex flex-col gap-3">
            <h2 className="font-heading text-xl">
              {g.label}
            </h2>
            {g.items.map((e) => (
              <EventCard key={e.id} event={e} now={now} onEdit={() => onEdit(e)} />
            ))}
          </Card>
        ))
      )}
      {past.length > 0 && (
        <Card>
          <button type="button" aria-expanded={showPast} onClick={() => setShowPast(!showPast)} className="flex min-h-11 w-full items-center gap-2 text-left">
            <span className="flex-1 font-heading text-xl">Past and done</span>
            <span className="text-sm text-muted">{past.length}</span>
            <Icon name="ChevronDown" size={18} className={`text-muted transition-transform ${showPast ? 'rotate-180' : ''}`} />
          </button>
          {showPast && (
            <div className="mt-3 flex flex-col gap-3">
              {past.slice(0, 50).map((e) => (
                <EventCard key={e.id} event={e} now={now} onEdit={() => onEdit(e)} compact />
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

/** Calendar & meetings: a month grid or an agenda, both from the same events. */
export default function Calendar() {
  const collections = useCollections();
  const now = useNow(60000);
  const [params, setParams] = useSearchParams();
  const [view, setViewState] = useState(readView);
  const [selected, setSelected] = useState(() => (/^\d{4}-\d{2}-\d{2}$/.test(params.get('d') || '') ? params.get('d') : dayKey()));
  const [editing, setEditing] = useState(() => {
    const id = params.get('e');
    return id && useStore.getState().collections.event?.[id] ? useStore.getState().collections.event[id] : null;
  });

  const setView = (v) => {
    setViewState(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* private browsing: the choice lasts until the page closes */
    }
  };
  const close = () => {
    setEditing(null);
    if (params.get('e')) setParams({}, { replace: true });
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <RoomHeading icon="CalendarDays">Calendar</RoomHeading>
        </div>
        <ViewToggle view={view} setView={setView} />
        <Button onClick={() => setEditing({ date: selected })}>
          <Icon name="Plus" size={16} /> Add event
        </Button>
      </div>
      {view === 'month' ? (
        <MonthView collections={collections} now={now} selected={selected} setSelected={setSelected} onAdd={(d) => setEditing({ date: d })} onEdit={setEditing} />
      ) : (
        <AgendaView collections={collections} now={now} onAdd={(d) => setEditing({ date: d })} onEdit={setEditing} />
      )}
      {editing && <EventEditor key={editing.id || `new-${editing.title || ''}-${editing.date}`} initial={editing} onClose={close} onSaved={(date) => setSelected(date)} onDuplicate={setEditing} />}
      <p className="text-xs text-[color:var(--shell-muted)]">
        Deadlines, exam dates and decision reviews from your other rooms show here too. Tap one to open it where it lives.
      </p>
    </div>
  );
}
