// Mentorship & LoR log: mentors, professors and supervisors, with dated conversation notes.
// "Last contacted" is worked out from her notes (or a date she set by hand), never stored twice.
import { isLive } from '../records.js';
import { daysBetween } from '../../lib/days.js';

export const MENTOR_CATEGORIES = ['Mentor', 'Professor', 'RA Supervisor', 'Peer/Alum'];
export const LOR_STATUSES = ['Not applicable', 'Potential', 'Asked', 'Agreed', 'Submitted'];
export const NOTE_KINDS = [
  { id: 'talk', label: 'Conversation', icon: 'MessageCircle' },
  { id: 'advice', label: 'Advice', icon: 'Lightbulb' },
  { id: 'shared', label: 'I shared', icon: 'Send' },
];

const live = (collections, c) => Object.values(collections?.[c] || {}).filter(isLive);
const day = (d) => (d ? String(d).slice(0, 10) : '');

/** Her notes about one person, newest first. */
export function notesFor(collections, mentorId) {
  return live(collections, 'mentorNote')
    .filter((n) => n.mentorId === mentorId)
    .sort((a, b) => day(b.date).localeCompare(day(a.date)) || String(b.createdAt).localeCompare(String(a.createdAt)));
}

/** The latest of the date she set by hand and her newest dated note. */
export function lastContacted(collections, mentor) {
  let last = day(mentor?.lastContacted);
  for (const n of live(collections, 'mentorNote')) if (n.mentorId === mentor?.id && day(n.date) > last) last = day(n.date);
  return last || null;
}

/** Letters of recommendation (Master's Compass) this person is writing, with the application names. */
export function lettersFor(collections, mentorId) {
  const apps = collections?.application || {};
  return live(collections, 'lorRequest')
    .filter((l) => l.mentorId === mentorId)
    .map((l) => ({ ...l, appNames: (l.applicationIds || []).map((id) => apps[id]).filter((a) => a && !a.deletedAt).map((a) => a.name || 'Untitled') }));
}

/**
 * Her people, filtered by category and LoR status ('all' for either), with what the cards show.
 * Sorted by the soonest follow-up, then by name; archived people go last.
 */
export function mentorList(collections, today, { category = 'all', lor = 'all', showArchived = false } = {}) {
  return live(collections, 'mentor')
    .filter((m) => (showArchived || !m.archived) && (category === 'all' || m.category === category) && (lor === 'all' || (m.lorStatus || 'Not applicable') === lor))
    .map((m) => {
      const last = lastContacted(collections, m);
      return {
        mentor: m,
        last,
        sinceLast: last ? daysBetween(last, today) : null,
        followupIn: m.nextFollowup ? daysBetween(today, day(m.nextFollowup)) : null,
      };
    })
    .sort(
      (a, b) =>
        Number(!!a.mentor.archived) - Number(!!b.mentor.archived) ||
        (a.followupIn ?? Infinity) - (b.followupIn ?? Infinity) ||
        String(a.mentor.name || '').localeCompare(String(b.mentor.name || ''))
    );
}

/** How many people are at each LoR status (for the pill counts). */
export function lorCounts(collections) {
  const out = Object.fromEntries(LOR_STATUSES.map((s) => [s, 0]));
  for (const m of live(collections, 'mentor')) if (!m.archived) out[m.lorStatus || 'Not applicable'] = (out[m.lorStatus || 'Not applicable'] || 0) + 1;
  return out;
}

/** A gentle line about the follow-up date. Never "overdue". */
export function followupText(days) {
  if (days == null) return 'No follow-up set';
  if (days < 0) return 'Follow-up date passed, whenever you’re ready';
  if (days === 0) return 'Follow up today';
  if (days === 1) return 'Follow up tomorrow';
  return `Follow up in ${days} days`;
}

export function sinceText(days) {
  if (days == null) return 'Not in touch yet';
  if (days <= 0) return 'Spoke today';
  if (days === 1) return 'Spoke yesterday';
  if (days < 60) return `Spoke ${days} days ago`;
  return `Spoke ${Math.round(days / 30)} months ago`;
}
