// Mind → Research: the ideas & paper bank (researchNote) and active research projects
// (researchProject). Lists, counts and filters are worked out here; never stored.
import { isLive } from '../records.js';
import { allTags, filterByTags } from './tags.js';

export const RESEARCH_TAGS = ['Health', 'Development', 'Finance', 'Policy', 'Econometrics'];

/** Kinds of note in the bank. The first three are the quick inbox; the rest are older notebook kinds. */
export const NOTE_KINDS = [
  { value: 'idea', label: 'Research question' },
  { value: 'dataset', label: 'Dataset' },
  { value: 'paper', label: 'Paper I skimmed' },
  { value: 'topic', label: 'Topic that excites me' },
  { value: 'thesis', label: 'Thesis idea' },
  { value: 'professor', label: 'Professor I admire' },
  { value: 'project', label: 'Note on my paper' },
];
export const noteKindLabel = (k) => NOTE_KINDS.find((x) => x.value === k)?.label || 'Note';

export const DRAFT_STATUSES = ['Idea', 'Reading & framing', 'Data work', 'Analysis', 'Drafting', 'Revising', 'Submitted', 'Published'];

const live = (byId) => Object.values(byId || {}).filter(isLive);
const newest = (a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''));

/** The bank, newest first, filtered by kind ('' = all) and tags. */
export function researchBank(collections, { kind = '', tags = [], mode = 'any', q = '' } = {}) {
  const all = live(collections.researchNote).sort(newest);
  const query = q.trim().toLowerCase();
  const list = filterByTags(all, tags, mode)
    .filter((n) => !kind || (n.kind || 'topic') === kind)
    .filter((n) => !query || `${n.title || ''} ${n.text || ''}`.toLowerCase().includes(query));
  return { list, total: all.length, tags: allTags([...all, ...RESEARCH_TAGS.map((t) => ({ tags: [t] }))]) };
}

/** Fix-list progress for one project. */
export function todoProgress(project) {
  const items = project?.todos || [];
  const done = items.filter((t) => t.done).length;
  return { done, total: items.length, open: items.length - done };
}

/** Active projects (by draft stage) and the put-away ones. */
export function researchProjects(collections) {
  const all = live(collections.researchProject).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || newest(a, b));
  return { active: all.filter((p) => !p.archived), archived: all.filter((p) => p.archived) };
}
