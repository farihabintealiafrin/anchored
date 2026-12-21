import { useMemo, useState } from 'react';
import Card from '../../components/ui/Card.jsx';
import Fold from '../../components/ui/Fold.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { toast } from '../../components/ui/toastStore.js';
import { useFocus } from '../../components/shell/focusStore.js';
import { courseStats, touchedText, parseModules } from '../../store/selectors/mind.js';
import { allTags, filterByTags } from '../../store/selectors/tags.js';
import TagFilter from '../../components/ui/TagFilter.jsx';
import { useMind, useLive, SectionTitle, Out, IconButton, EditSheet } from './shared.jsx';

const PLATFORMS = ['Coursera', 'DataCamp', 'Yale', 'edX', 'YouTube', 'Other'];
const CERTS = ['Not started', 'In progress', 'Earned', 'No certificate'];
const courseFields = (tags) => [
  { key: 'title', label: 'Course' },
  { key: 'platform', label: 'Platform', type: 'select', options: PLATFORMS },
  { key: 'provider', label: 'Provider (e.g. Yale)' },
  { key: 'link', label: 'Link', type: 'url', placeholder: 'https://' },
  { key: 'estHours', label: 'Estimated hours', type: 'number' },
  { key: 'certificate', label: 'Certificate', type: 'select', options: CERTS },
  { key: 'nextStep', label: 'Next 15-minute step', wide: true },
  { key: 'tags', label: 'Tags', type: 'tagInput', suggestions: tags, hint: 'e.g. data, psychology, for the master’s. Use them to filter your courses.' },
  { key: 'notes', label: 'Notes', type: 'textarea', rows: 6, placeholder: 'What you are learning, links, questions, anything to remember.' },
];

/** Active courses are capped (3 by default) so she doesn't spread herself thin. */
export function setCourseStatus(collections, course, status, cap) {
  const s = useStore.getState();
  if (status === 'active') {
    const active = Object.values(collections.course || {}).filter((c) => !c.deletedAt && c.status === 'active' && c.id !== course.id).length;
    if (active >= cap) {
      toast({ message: `You already have ${cap} active courses. Finish or rest one first; this one will wait kindly on the Someday shelf.` });
      return false;
    }
  }
  s.update('course', course.id, { status });
  return true;
}

/** Notes inside a course: read them, or write and they save when you leave the box. */
function CourseNotes({ course }) {
  const [text, setText] = useState(course.notes || '');
  const id = `notes-${course.id}`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        Notes
      </label>
      <textarea
        id={id}
        rows={6}
        className={inputClass}
        value={text}
        placeholder="Nothing here yet. Want to jot down one thing you learned?"
        onChange={(e) => setText(e.target.value)}
        onBlur={() => text !== (course.notes || '') && useStore.getState().update('course', course.id, { notes: text })}
      />
      <p className="text-xs text-muted">Saves when you tap outside the box.</p>
    </div>
  );
}

function CourseCard({ course, cap, tags }) {
  const { collections, today } = useMind();
  const stats = useMemo(() => courseStats(collections, course), [collections, course]);
  const [open, setOpen] = useState(false);
  const [paste, setPaste] = useState('');
  const running = useFocus((st) => st.running);
  const s = useStore.getState;

  function addModules() {
    const titles = parseModules(paste);
    titles.forEach((title, i) => s().add('module', { courseId: course.id, title, done: false, order: stats.total + i }));
    setPaste('');
  }

  return (
    <li className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-widest text-muted">{[course.provider, course.platform].filter(Boolean).join(' · ')}</p>
          <p className="font-heading text-xl">{course.title || 'Untitled course'}</p>
        </div>
        <IconButton icon="Pencil" label={`Edit ${course.title}`} onClick={() => setOpen('edit')} />
      </div>
      {(course.tags || []).length > 0 && (
        <ul className="flex flex-wrap gap-1" aria-label="Tags">
          {course.tags.map((t) => (
            <li key={t} className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">
              {t}
            </li>
          ))}
        </ul>
      )}
      <div className="h-2 overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuenow={stats.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${course.title} progress`}>
        <div className="h-full rounded-full bg-accent" style={{ width: `${stats.pct}%` }} />
      </div>
      <p className="text-sm text-muted">
        {stats.total ? `${stats.done} of ${stats.total} modules · ` : ''}
        {stats.hours} h focused{course.estHours ? ` of about ${course.estHours}` : ''} · {course.certificate || 'Not started'}
      </p>
      <p className="text-sm text-muted">{touchedText(stats.lastTouched, today)}</p>
      {course.nextStep && (
        <p className="flex items-start gap-2 rounded-xl bg-surface p-2 text-sm">
          <Icon name="Sparkles" size={16} className="mt-0.5 text-accent" />
          <span>
            <strong>Next 15 minutes:</strong> {course.nextStep}
          </span>
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {course.status === 'active' && (
          <Button variant="soft" disabled={!!running} onClick={() => useFocus.getState().start({ minutes: 15, link: { kind: 'course', id: course.id, label: course.title } })}>
            <Icon name="Timer" size={16} /> Start 15 minutes
          </Button>
        )}
        <Button variant="ghost" onClick={() => setOpen(open === 'modules' ? false : 'modules')} aria-expanded={open === 'modules'}>
          <Icon name="ListChecks" size={16} /> Modules
        </Button>
        <Button variant="ghost" onClick={() => setOpen(open === 'notes' ? false : 'notes')} aria-expanded={open === 'notes'}>
          <Icon name="PencilLine" size={16} /> Notes{course.notes ? '' : ' (empty)'}
        </Button>
        {course.link && <Out href={course.link} className="text-sm">Open</Out>}
      </div>
      {open === 'notes' && <CourseNotes course={course} />}
      {open === 'modules' && (
        <div className="flex flex-col gap-2">
          <ul className="flex flex-col gap-1">
            {stats.modules.map((m) => (
              <li key={m.id} className="flex items-center gap-2">
                <label className="flex min-h-11 flex-1 items-center gap-2 text-sm">
                  <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!m.done} onChange={(e) => s().update('module', m.id, { done: e.target.checked })} />
                  <span className={m.done ? 'line-through decoration-1 opacity-70' : ''}>{m.title}</span>
                </label>
                <IconButton icon="X" label={`Remove ${m.title}`} onClick={() => s().remove('module', m.id, { label: 'Module removed' })} className="text-muted" />
              </li>
            ))}
          </ul>
          <label className="text-sm font-semibold" htmlFor={`paste-${course.id}`}>
            Add modules (paste a list, one per line)
          </label>
          <textarea id={`paste-${course.id}`} rows={3} className={inputClass} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={'Week 1: Misconceptions about happiness\nWeek 2: Why our expectations are so bad'} />
          <Button variant="soft" className="w-fit" disabled={!parseModules(paste).length} onClick={addModules}>
            Add {parseModules(paste).length || ''} modules
          </Button>
        </div>
      )}
      <div className="flex flex-wrap gap-2 border-t border-line pt-2 text-sm">
        {course.status !== 'active' && (
          <Button variant="quiet" onClick={() => setCourseStatus(collections, course, 'active', cap)}>
            Make it active
          </Button>
        )}
        {course.status !== 'someday' && (
          <Button variant="quiet" onClick={() => setCourseStatus(collections, course, 'someday', cap)}>
            Move to Someday
          </Button>
        )}
        {course.status !== 'done' && (
          <Button variant="quiet" onClick={() => setCourseStatus(collections, course, 'done', cap)}>
            Finished
          </Button>
        )}
      </div>
      {open === 'edit' && <EditSheet collection="course" editing={{ ...course, tags: course.tags || [], notes: course.notes || '' }} onClose={() => setOpen(false)} fields={courseFields(tags)} title="Edit course" removeLabel="Course removed" />}
    </li>
  );
}

export default function Courses() {
  const { collections, settings } = useMind();
  const cap = Number(settings.activeCourseCap) || 3;
  const all = useLive(collections, 'course');
  const [adding, setAdding] = useState(null);
  const [picked, setPicked] = useState([]);
  const [mode, setMode] = useState('any');
  const tags = useMemo(() => allTags(all), [all]);
  const chosen = picked.filter((t) => tags.includes(t));
  const shown = filterByTags(all, chosen, mode);
  const active = shown.filter((c) => c.status === 'active');
  const someday = shown.filter((c) => c.status === 'someday');
  const done = shown.filter((c) => c.status === 'done');
  const activeCount = all.filter((c) => c.status === 'active').length;
  const card = (c) => <CourseCard key={c.id} course={c} cap={cap} tags={tags} />;
  return (
    <div className="flex flex-col gap-4">
      {all.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <TagFilter tags={tags} selected={chosen} onChange={setPicked} mode={mode} onMode={setMode} label="Filter courses by tags" />
          {chosen.length > 0 && (
            <p className="text-sm text-[color:var(--shell-muted)]" aria-live="polite">
              {shown.length} of {all.length} courses with {mode === 'all' ? 'all of' : ''} {chosen.join(mode === 'all' ? ' + ' : ' or ')}
            </p>
          )}
        </div>
      )}
      <Card>
        <SectionTitle
          icon="GraduationCap"
          sub={`${activeCount} of ${cap} active. Fewer at once means more of them finished.`}
          action={
            <Button variant="soft" onClick={() => setAdding({ new: true, title: '', platform: 'Coursera', provider: '', link: '', estHours: '', certificate: 'Not started', nextStep: '', tags: [...chosen], notes: '' })}>
              <Icon name="Plus" size={16} /> Add
            </Button>
          }
        >
          Active courses
        </SectionTitle>
        {!active.length && <p className="text-sm text-muted">{chosen.length ? 'No active course has these tags.' : "Nothing active. Pick one from Someday when you're ready."}</p>}
        <ul className="grid gap-3 lg:grid-cols-2">
          {active.map(card)}
        </ul>
      </Card>
      <Card>
        <SectionTitle icon="Archive" sub="Courses waiting kindly for their turn.">
          Someday shelf
        </SectionTitle>
        {!someday.length && <p className="text-sm text-muted">Nothing here yet.</p>}
        <ul className="grid gap-3 lg:grid-cols-2">
          {someday.map(card)}
        </ul>
      </Card>
      {done.length > 0 && (
        <Fold name="courses-completed" title="Completed" icon="Archive" defaultOpen={false} summary={`${done.length} finished, notes and modules kept`}>
          <ul className="grid gap-3 lg:grid-cols-2">
            {done.map(card)}
          </ul>
        </Fold>
      )}
      <EditSheet
        collection="course"
        editing={adding}
        onClose={() => setAdding(null)}
        fields={courseFields(tags)}
        title="Add a course"
        toRecord={(d) => ({ ...d, status: activeCount < cap ? 'active' : 'someday', order: Date.now() })}
        onAdded={(c) => c.status === 'someday' && toast({ message: `You have ${cap} active courses, so this one is resting on the Someday shelf for now.` })}
      />
    </div>
  );
}
