import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { useStore } from '../store/index.js';
import { seedBasics } from '../store/seed.js';
import { COLLECTIONS } from '../store/schema.js';
import { buildExport } from '../lib/backup.js';
import { upcomingDeadlines } from '../store/selectors/today.js';
import { remindersOn, pushScheduleRows } from '../store/selectors/reminders.js';
import { searchIndex } from '../store/selectors/search.js';
import { DEFAULT_SETTINGS } from '../config/app.js';
import { mentorList, lastContacted, lettersFor, lorCounts, followupText, sinceText, notesFor } from '../store/selectors/mentors.js';
import Mind from '../rooms/mind/Mind.jsx';

const live = (c) => Object.values(useStore.getState().collections[c] || {}).filter((r) => !r.deletedAt);
const EMOJI = /\p{Extended_Pictographic}/u;

const mk = (over = {}) => ({ id: 'm1', collection: 'mentor', name: 'Dr. A', category: 'Professor', lorStatus: 'Potential', createdAt: '2026-12-01', ...over });
const note = (over = {}) => ({ id: 'n1', collection: 'mentorNote', mentorId: 'm1', date: '2026-12-10', kind: 'talk', text: 'Talked about RA work', createdAt: '2026-12-10', ...over });

describe('mentor selectors', () => {
  it('works out last contacted from her notes or the date she set, whichever is later', () => {
    const c = { mentor: { m1: mk({ lastContacted: '2026-12-05' }) }, mentorNote: { n1: note() } };
    expect(lastContacted(c, c.mentor.m1)).toBe('2026-12-10');
    c.mentor.m1.lastContacted = '2026-12-12';
    expect(lastContacted(c, c.mentor.m1)).toBe('2026-12-12');
    expect(lastContacted({ mentor: { m1: mk() } }, mk())).toBe(null);
    // a removed note doesn't count
    expect(lastContacted({ mentorNote: { n1: note({ deletedAt: 'x' }) } }, mk())).toBe(null);
  });

  it('filters by category and letter status, soonest follow-up first, archived hidden', () => {
    const c = {
      mentor: {
        m1: mk({ nextFollowup: '2026-12-30' }),
        m2: mk({ id: 'm2', name: 'B', category: 'Mentor', lorStatus: 'Agreed', nextFollowup: '2026-12-20' }),
        m3: mk({ id: 'm3', name: 'C', category: 'Peer/Alum', lorStatus: undefined }),
        m4: mk({ id: 'm4', name: 'D', archived: true }),
      },
    };
    expect(mentorList(c, '2026-12-16').map((x) => x.mentor.id)).toEqual(['m2', 'm1', 'm3']);
    expect(mentorList(c, '2026-12-16', { category: 'Professor' }).map((x) => x.mentor.id)).toEqual(['m1']);
    expect(mentorList(c, '2026-12-16', { lor: 'Not applicable' }).map((x) => x.mentor.id)).toEqual(['m3']);
    expect(mentorList(c, '2026-12-16', { showArchived: true }).at(-1).mentor.id).toBe('m4');
    expect(mentorList(c, '2026-12-16')[0].followupIn).toBe(4);
    expect(lorCounts(c)).toMatchObject({ Potential: 1, Agreed: 1, 'Not applicable': 1 });
  });

  it('speaks gently about dates, never "overdue"', () => {
    expect(followupText(-3)).not.toMatch(/overdue|late|missed/i);
    expect(followupText(0)).toBe('Follow up today');
    expect(followupText(5)).toBe('Follow up in 5 days');
    expect(sinceText(null)).toBe('Not in touch yet');
    expect(sinceText(90)).toBe('Spoke 3 months ago');
  });

  it('lists the letters a person is writing, with application names', () => {
    const c = {
      application: { a1: { id: 'a1', name: 'LSE MSc' } },
      lorRequest: { l1: { id: 'l1', mentorId: 'm1', applicationIds: ['a1'] }, l2: { id: 'l2', mentorId: 'other' } },
    };
    expect(lettersFor(c, 'm1')).toHaveLength(1);
    expect(lettersFor(c, 'm1')[0].appNames).toEqual(['LSE MSc']);
  });
});

describe('follow-ups reach Do First and reminders', () => {
  it('puts follow-ups within 14 days in Do First, not archived people', () => {
    const c = { mentor: { m1: mk({ nextFollowup: '2026-12-20' }), m2: mk({ id: 'm2', nextFollowup: '2026-12-18', archived: true }) } };
    const list = upcomingDeadlines(c, '2026-12-16');
    expect(list).toEqual([{ id: 'mentor:m1', title: 'Follow up with Dr. A', days: 4, source: 'mentor' }]);
  });

  it('rings on the follow-up date only when she turned the reminder on', () => {
    const day = new Date(2026, 11, 20, 8, 0);
    const off = { mentor: { m1: mk({ nextFollowup: '2026-12-20' }) } };
    expect(remindersOn(off, DEFAULT_SETTINGS, day).filter((r) => r.kind === 'mentor')).toHaveLength(0);
    const on = { mentor: { m1: mk({ nextFollowup: '2026-12-20', followupReminder: true, followupTime: '10:30' }) } };
    const r = remindersOn(on, DEFAULT_SETTINGS, day).find((x) => x.kind === 'mentor');
    expect(r.title).toBe('Follow up with Dr. A');
    expect(r.at.getHours()).toBe(10);
    expect(r.route).toBe('/mind/mentors');
    expect(remindersOn(on, DEFAULT_SETTINGS, new Date(2026, 11, 19)).filter((x) => x.kind === 'mentor')).toHaveLength(0);
    // and closed-app push gets it too
    const rows = pushScheduleRows(on, DEFAULT_SETTINGS, new Date(2026, 11, 16, 12, 0));
    expect(rows.some((x) => x.key === 'mentor:m1:2026-12-20')).toBe(true);
    // default time is 9 in the morning
    const def = { mentor: { m1: mk({ nextFollowup: '2026-12-20', followupReminder: true }) } };
    expect(remindersOn(def, DEFAULT_SETTINGS, day).find((x) => x.kind === 'mentor').at.getHours()).toBe(9);
  });

  it('is backed up, and searchable', () => {
    expect(COLLECTIONS).toEqual(expect.arrayContaining(['mentor', 'mentorNote']));
    const c = { mentor: { m1: mk() }, mentorNote: { n1: note() } };
    const out = buildExport(c);
    expect(out.collections.mentor).toHaveLength(1);
    expect(out.collections.mentorNote).toHaveLength(1);
    const idx = searchIndex(c, '2026-12-16');
    expect(idx.some((i) => i.kind === 'Mentor' && i.to === '/mind/mentors')).toBe(true);
    expect(idx.some((i) => i.kind === 'Mentor note')).toBe(true);
  });
});

describe('Mind → Mentors', () => {
  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 16, 10, 0));
    await useStore.getState().init('mentor-user');
    seedBasics();
  });

  const at = (path) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/mind/*" element={<Mind />} />
        </Routes>
      </MemoryRouter>
    );

  it('starts with an invitation, adds a person, logs a conversation and turns on the reminder', () => {
    const { container, unmount } = at('/mind/mentors');
    expect(screen.getByRole('link', { name: 'Mentors' })).toBeTruthy();
    expect(screen.getByText(/Nothing here yet/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Add person/ }));
    const sheet = screen.getByRole('dialog', { name: 'Add a person' });
    fireEvent.change(within(sheet).getByLabelText('Name'), { target: { value: 'Prof. Rahman' } });
    fireEvent.change(within(sheet).getByLabelText('Category'), { target: { value: 'RA Supervisor' } });
    fireEvent.click(within(sheet).getByRole('button', { name: /^Save/ }));
    const m = live('mentor')[0];
    expect(m.name).toBe('Prof. Rahman');
    expect(m.category).toBe('RA Supervisor');

    // the drawer opens straight away
    const drawer = screen.getByRole('dialog', { name: 'Prof. Rahman' });
    fireEvent.change(within(drawer).getByLabelText(/What you talked about/), { target: { value: 'Advised me to read two papers' } });
    fireEvent.change(within(drawer).getByLabelText('Kind'), { target: { value: 'advice' } });
    fireEvent.click(within(drawer).getByRole('button', { name: 'Add note' }));
    const notes = notesFor(useStore.getState().collections, m.id);
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({ kind: 'advice', date: '2026-12-16' });
    expect(within(drawer).getByLabelText('Last contacted').value).toBe('2026-12-16');

    fireEvent.change(within(drawer).getByLabelText('Next follow-up'), { target: { value: '2027-01-10' } });
    fireEvent.click(within(drawer).getByLabelText(/Send me a reminder/));
    fireEvent.change(within(drawer).getByLabelText('Letter of recommendation'), { target: { value: 'Asked' } });
    const saved = useStore.getState().collections.mentor[m.id];
    expect(saved).toMatchObject({ nextFollowup: '2027-01-10', followupReminder: true, lorStatus: 'Asked' });
    expect(saved.lastContacted).toBeFalsy(); // derived from the note, not copied
    expect(EMOJI.test(container.textContent)).toBe(false);
    fireEvent.click(within(drawer).getByRole('button', { name: 'Close' }));

    // the card shows the follow-up and filters work
    expect(screen.getByText(/Prof. Rahman/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Professor' }));
    expect(screen.getByText('No one matches these filters.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Asked · 1/ }));
    fireEvent.click(screen.getByRole('button', { name: 'RA Supervisor' }));
    expect(screen.getByText(/Prof. Rahman/)).toBeTruthy();
    unmount();
  });

  it('links a letter in Master’s Compass to a mentor, and the drawer shows it', () => {
    const m = live('mentor')[0];
    act(() => {
      useStore.getState().add('lorRequest', { mentorId: m.id, referee: m.name, applicationIds: [], askedOn: '2026-12-16' });
    });
    expect(lettersFor(useStore.getState().collections, m.id)).toHaveLength(1);
    const { unmount } = at('/mind/mentors');
    fireEvent.click(screen.getByRole('button', { name: /Prof. Rahman/ }));
    expect(screen.getByText(/asked 2026-12-16/)).toBeTruthy();
    unmount();
  });
});
