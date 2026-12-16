// Global search for the command palette. Plain records only: the Private Journal (vault)
// is never indexed, archive entries marked private are skipped, and sealed letters show
// only their title, never their words.
import { isLive } from '../records.js';
import { isSealed } from './heart.js';

const live = (collections, c) => Object.values(collections[c] || {}).filter(isLive);
const clip = (s, n = 90) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

const SOURCES = [
  { c: 'event', kind: 'Calendar event', icon: 'CalendarDays', title: (r) => r.title, body: (r) => [r.category, r.date, r.location, r.prepNotes?.body].filter(Boolean).join(' '), to: (r) => `/calendar?d=${r.date}&e=${r.id}` },
  { c: 'task', kind: 'Task', icon: 'ListChecks', title: (r) => r.title, to: () => '/today' },
  { c: 'takeaway', kind: 'Takeaway', icon: 'Pin', title: (r) => r.text, body: (r) => (r.tags || []).join(' '), to: () => '/goals' },
  { c: 'goal', kind: 'Goal', icon: 'Target', title: (r) => r.title || r.name, to: () => '/goals' },
  { c: 'habit', kind: 'Habit', icon: 'SquareCheck', title: (r) => r.name, to: () => '/goals/habits' },
  { c: 'book', kind: 'Book', icon: 'BookOpen', title: (r) => r.title, body: (r) => [r.author, r.notes].filter(Boolean).join(' '), to: () => '/mind/books' },
  { c: 'bookQuote', kind: 'Book quote', icon: 'Quote', title: (r) => r.text, to: () => '/mind/books' },
  { c: 'newsSaved', kind: 'Saved story', icon: 'Newspaper', title: (r) => r.title, body: (r) => [r.sourceName, r.summary].filter(Boolean).join(' '), to: () => '/mind/news' },
  { c: 'course', kind: 'Course', icon: 'GraduationCap', title: (r) => r.title, body: (r) => [(r.tags || []).join(' '), r.notes].filter(Boolean).join(' '), to: () => '/mind/courses' },
  { c: 'tidyJob', kind: 'Declutter job', icon: 'Eraser', title: (r) => r.title, body: (r) => [(r.steps || []).map((x) => x.text).join(' '), r.notes].filter(Boolean).join(' '), to: () => '/body/declutter' },
  { c: 'makeProject', kind: 'Thing to make', icon: 'Shapes', title: (r) => r.title, body: (r) => [(r.tags || []).join(' '), r.notes, r.steps].filter(Boolean).join(' '), to: () => '/body/make' },
  { c: 'hifzPiece', kind: 'Memorised piece', icon: 'BookOpen', title: (r) => [r.surah, r.ayahs].filter(Boolean).join(' '), to: () => '/faith/memorise' },
  { c: 'programme', kind: 'Programme', icon: 'Compass', title: (r) => [r.programmeName, r.university].filter(Boolean).join(' · '), to: () => '/mind/compass' },
  { c: 'opportunity', kind: 'Opportunity', icon: 'Telescope', title: (r) => r.title, body: (r) => [r.why, r.where, r.fit, r.notes, r.watchOut].filter(Boolean).join(' '), to: () => '/mind/opportunities' },
  { c: 'opportunityStep', kind: 'Plan step', icon: 'ListChecks', title: (r) => r.text, body: (r) => r.notes, to: () => '/mind/opportunities?view=year' },
  { c: 'application', kind: 'Application', icon: 'FileText', title: (r) => r.name, to: () => '/mind/applications' },
  { c: 'mentor', kind: 'Mentor', icon: 'Users', title: (r) => r.name, body: (r) => [r.category, r.roleAffiliation, r.about].filter(Boolean).join(' '), to: () => '/mind/mentors' },
  { c: 'mentorNote', kind: 'Mentor note', icon: 'NotebookPen', title: (r) => r.text, to: () => '/mind/mentors' },
  { c: 'debate', kind: 'Talk or idea', icon: 'Mic', title: (r) => r.title || r.motion, body: (r) => r.notes, to: () => '/mind/ideas' },
  { c: 'dare', kind: 'Dare', icon: 'Flame', title: (r) => r.text, body: (r) => [r.happened, r.learned].filter(Boolean).join(' '), to: () => '/courage' },
  { c: 'decision', kind: 'Decision', icon: 'Scale', title: (r) => r.title, to: (r) => `/courage/decisions/${r.id}` },
  { c: 'lifeDirection', kind: 'Life direction', icon: 'Signpost', title: (r) => r.title, to: () => '/courage/directions' },
  { c: 'meal', kind: 'Recipe', icon: 'Utensils', title: (r) => r.name, to: () => '/body/meals' },
  { c: 'letter', kind: 'Letter', icon: 'MailOpen', title: (r) => r.title || 'A letter', body: (r, today) => (isSealed(r, today) ? '' : r.body), to: (r) => `/heart?l=${r.id}` },
  { c: 'reflection', kind: 'Reflection', icon: 'BookMarked', title: (r) => r.title || r.prompt || 'Untitled', body: (r) => r.body, to: () => '/heart/reflections' },
  { c: 'archiveEntry', kind: 'Journal archive', icon: 'Archive', title: (r) => r.title || r.date, body: (r) => r.body, skip: (r) => r.private, to: () => '/heart/archive' },
  { c: 'noteFromPastMe', kind: 'Note from past me', icon: 'MailOpen', title: (r) => r.text, to: () => '/heart/reflections' },
  { c: 'quote', kind: 'Quote', icon: 'MessageSquareQuote', title: (r) => r.text, body: (r) => r.author, to: () => '/settings?edit=quote' },
];

/** One flat list of searchable items. Never touches the `vault` collection. */
export function searchIndex(collections, today) {
  const out = [];
  for (const src of SOURCES) {
    for (const r of live(collections, src.c)) {
      if (src.skip?.(r)) continue;
      const title = clip(src.title(r), 80);
      if (!title) continue;
      const body = String(src.body?.(r, today) || '');
      out.push({ id: `${src.c}:${r.id}`, kind: src.kind, icon: src.icon, title, body: body.slice(0, 4000), snippet: clip(body), to: src.to(r) });
    }
  }
  return out;
}

export const SEARCHED = SOURCES.map((s) => s.c);
