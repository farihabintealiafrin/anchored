import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useStore } from '../store/index.js';
import { COLLECTIONS } from '../store/schema.js';
import { DEFAULT_SETTINGS } from '../config/app.js';
import {
  agenda, countdown, eventRemindersOn, googleCalendarUrl, itemsByDay, monthGrid, offsetFireTime, offsetsOf, safeLink,
} from '../store/selectors/calendar.js';
import { remindersOn, pushScheduleRows } from '../store/selectors/reminders.js';
import { upcomingDeadlines } from '../store/selectors/today.js';
import { searchIndex } from '../store/selectors/search.js';
import { buildEventIcs } from '../lib/ics.js';
import Calendar from '../rooms/calendar/Calendar.jsx';

const NOW = new Date(2026, 11, 16, 9, 0); // Wed 16 Dec 2026, 9 am
const ev = (over) => ({ id: 'e1', title: 'Supervisor call', category: 'Meeting', date: '2026-12-17', startTime: '15:00', endTime: '16:00', ...over });

describe('calendar events', () => {
  it('is a collection in the one store (so backup and sync include it)', () => {
    expect(COLLECTIONS).toContain('event');
  });

  it('uses each kind’s default reminders until she chooses her own', () => {
    expect(offsetsOf(ev())).toEqual(['1d', '1h']);
    expect(offsetsOf(ev({ category: 'Exam' }))).toEqual(['1w', '1d']);
    expect(offsetsOf(ev({ reminderOffsets: ['15m', 'nonsense'] }))).toEqual(['15m']);
    expect(offsetsOf(ev({ reminderOffsets: [] }))).toEqual([]);
  });

  it('works out reminder times, with gentle hours for all-day events', () => {
    expect(offsetFireTime(ev(), '1h')).toEqual(new Date(2026, 11, 17, 14, 0));
    expect(offsetFireTime(ev(), '1d')).toEqual(new Date(2026, 11, 16, 15, 0));
    const allDay = ev({ startTime: '', category: 'Deadline' });
    expect(offsetFireTime(allDay, '1w')).toEqual(new Date(2026, 11, 10, 9, 0));
    expect(offsetFireTime(allDay, '0')).toEqual(new Date(2026, 11, 17, 8, 0));
  });

  it('rings through the existing reminder system and closed-app push', () => {
    const c = { event: { e1: ev() } };
    const today = eventRemindersOn(c, NOW);
    expect(today).toHaveLength(1);
    expect(today[0].title).toBe('Tomorrow: Supervisor call');
    expect(remindersOn(c, DEFAULT_SETTINGS, NOW).some((r) => r.kind === 'event')).toBe(true);
    const rows = pushScheduleRows(c, DEFAULT_SETTINGS, NOW, 3);
    expect(rows.map((r) => r.title)).toEqual(['Tomorrow: Supervisor call', 'In an hour: Supervisor call']);
    // Done events and removed events stay quiet.
    expect(eventRemindersOn({ event: { e1: ev({ done: true }) } }, NOW)).toHaveLength(0);
    expect(eventRemindersOn({ event: { e1: ev({ deletedAt: 'x' }) } }, NOW)).toHaveLength(0);
    // All-day "at the start", 15 min and 1 hour ring once, not three times.
    const allDay = { event: { e1: ev({ startTime: '', date: '2026-12-16', reminderOffsets: ['0', '15m', '1h'] }) } };
    expect(eventRemindersOn(allDay, NOW)).toHaveLength(1);
  });

  it('counts down kindly and never says overdue', () => {
    expect(countdown(ev({ date: '2026-12-16', startTime: '09:30' }), NOW)).toBe('In 30 min');
    expect(countdown(ev({ date: '2026-12-16', startTime: '12:00' }), NOW)).toBe('In 3 hours');
    expect(countdown(ev(), NOW)).toBe('Tomorrow');
    expect(countdown(ev({ date: '2026-12-23' }), NOW)).toBe('In 7 days');
    expect(countdown(ev({ date: '2026-12-10' }), NOW)).toBe('Passed');
    expect(countdown(ev({ date: '2026-12-16', startTime: '08:30', endTime: '10:00' }), NOW)).toBe('Now');
  });

  it('splits the agenda into upcoming and past', () => {
    const c = { event: { a: ev({ id: 'a', date: '2026-12-20' }), b: ev({ id: 'b', date: '2026-12-01' }), d: ev({ id: 'd', date: '2026-12-18', done: true }), x: ev({ id: 'x', date: '' }) } };
    const { upcoming, past } = agenda(c, NOW);
    expect(upcoming.map((e) => e.id)).toEqual(['a']);
    expect(past.map((e) => e.id).sort()).toEqual(['b', 'd']);
  });

  it('builds a six-week month grid starting on Sunday', () => {
    const g = monthGrid('2026-12');
    expect(g).toHaveLength(42);
    expect(g[0].key).toBe('2026-11-29');
    expect(g.find((c) => c.key === '2026-12-01').inMonth).toBe(true);
  });

  it('shows other rooms’ dates once, from where they live, with no copies', () => {
    const c = {
      event: { e1: ev() },
      application: { a1: { id: 'a1', name: 'Oxford MSc', deadline: '2026-12-20', stage: 'Applying' } },
    };
    const byDay = itemsByDay(c, '2026-12-01', '2026-12-31');
    expect(byDay['2026-12-17'][0].kind).toBe('event');
    expect(byDay['2026-12-20']).toEqual([expect.objectContaining({ kind: 'linked', title: 'Oxford MSc', to: '/mind/applications' })]);
    expect(Object.values(byDay).flat().filter((i) => i.id.includes('e1'))).toHaveLength(1);
  });

  it('reaches Do First: deadlines up to 14 days, meetings today and tomorrow', () => {
    const c = { event: { m: ev({ id: 'm', date: '2026-12-17' }), far: ev({ id: 'far', date: '2026-12-25' }), dl: ev({ id: 'dl', category: 'Deadline', date: '2026-12-25' }) } };
    const ids = upcomingDeadlines(c, '2026-12-16').map((d) => d.id);
    expect(ids).toEqual(['event:m', 'event:dl']);
  });

  it('makes a Google Calendar link without her prep notes', () => {
    const url = new URL(googleCalendarUrl(ev({ meetingLink: 'https://meet.example/abc', prepNotes: { body: 'private thoughts' } }), 'Asia/Dhaka'));
    expect(url.hostname).toBe('calendar.google.com');
    expect(url.searchParams.get('action')).toBe('TEMPLATE');
    expect(url.searchParams.get('dates')).toBe('20261217T150000/20261217T160000');
    expect(url.searchParams.get('ctz')).toBe('Asia/Dhaka');
    expect(url.searchParams.get('details')).toContain('https://meet.example/abc');
    expect(url.toString()).not.toContain('private');
    const allDay = new URL(googleCalendarUrl(ev({ startTime: '' })));
    expect(allDay.searchParams.get('dates')).toBe('20261217/20261218');
  });

  it('only opens real web links', () => {
    expect(safeLink('zoom.us/j/123')).toBe('https://zoom.us/j/123');
    expect(safeLink('javascript:alert(1)')).toBe('');
    expect(safeLink('')).toBe('');
  });

  it('writes a one-event calendar file with alarms', () => {
    const ics = buildEventIcs(ev(), { start: new Date(2026, 11, 17, 15), end: new Date(2026, 11, 17, 16), offsets: [60, 1440] });
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(2);
    expect(ics).toContain('TRIGGER:-PT60M');
  });

  it('is searchable, prep notes included', () => {
    const hits = searchIndex({ event: { e1: ev({ prepNotes: { body: 'ask about funding' } }) } }, '2026-12-16');
    expect(hits[0]).toEqual(expect.objectContaining({ kind: 'Calendar event', to: '/calendar?d=2026-12-17&e=e1' }));
    expect(hits[0].body).toContain('funding');
  });
});

describe('the Calendar room', () => {
  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    localStorage.removeItem('anchored.calendarView');
    await useStore.getState().init('calendar-user');
  });

  it('adds an event from a date, shows it on the grid and in the agenda', () => {
    render(
      <MemoryRouter initialEntries={['/calendar']}>
        <Calendar />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: /^18 December/ }));
    expect(screen.getByText(/Nothing on this day yet/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /Add event/ })[1]);
    fireEvent.change(screen.getByLabelText('What is it?'), { target: { value: 'Coffee with Dr. A' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const saved = Object.values(useStore.getState().collections.event);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toEqual(expect.objectContaining({ date: '2026-12-18', category: 'Meeting', startTime: '10:00', reminderOffsets: ['1d', '1h'] }));
    expect(screen.getByRole('button', { name: /^18 December, 1 thing/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Add to Google Calendar/ }).getAttribute('target')).toBe('_blank');
    fireEvent.click(screen.getByRole('button', { name: /Agenda/ }));
    expect(screen.getByText('Coffee with Dr. A')).toBeTruthy();
    expect(screen.getByText('In 2 days')).toBeTruthy();
    expect(localStorage.getItem('anchored.calendarView')).toBe('agenda');
  });
});
