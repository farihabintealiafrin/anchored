import { useMemo, useState } from 'react';
import { FoldHeading } from '../../components/ui/Fold.jsx';
import Fuse from 'fuse.js';
import Card from '../../components/ui/Card.jsx';
import Fold from '../../components/ui/Fold.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import GoalCard, { GoalEditor, ChangeLogForm } from './GoalCard.jsx';
import { useList } from '../../store/hooks.js';
import { useStore } from '../../store/index.js';
import { GOAL_AREAS } from '../../data/seed/goals.js';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import Tick from '../../components/ui/Tick.jsx';

function Takeaways() {
  const items = useList('takeaway');
  const [q, setQ] = useState('');
  const [text, setText] = useState('');
  const [tags, setTags] = useState('');
  const fuse = useMemo(() => new Fuse(items, { keys: ['text', 'tags'], threshold: 0.35 }), [items]);
  const shown = (q.trim() ? fuse.search(q).map((r) => r.item) : items).slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  const s = useStore.getState();
  return (
    <Fold name="goals-takeaways" title="Key Takeaways" sub="Lessons worth keeping. Pin the ones you want to see first." summary={`${items.length} ${items.length === 1 ? 'lesson' : 'lessons'} kept. Tap to open.`}>
      <form
        className="flex flex-col gap-2 md:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          s.add('takeaway', { text: text.trim(), tags: tags.split(',').map((t) => t.trim()).filter(Boolean), pinned: false });
          setText('');
          setTags('');
        }}
      >
        <input className={inputClass} placeholder="A lesson I learned…" value={text} onChange={(e) => setText(e.target.value)} aria-label="New takeaway" />
        <input className={`${inputClass} md:w-48`} placeholder="tags, comma, separated" value={tags} onChange={(e) => setTags(e.target.value)} aria-label="Tags" />
        <Button type="submit" variant="soft">
          Add
        </Button>
      </form>
      <input className={`${inputClass} mt-3`} placeholder="Search takeaways" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search takeaways" />
      <ul className="mt-3 grid gap-2 md:grid-cols-2">
        {shown.map((t) => (
          <li key={t.id} className={`rounded-xl p-3 ${t.pinned ? 'border border-accent bg-surface-2' : 'bg-surface-2'}`}>
            <p>{t.text}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {(t.tags || []).map((tag) => (
                <button key={tag} className="rounded-full bg-surface px-2 text-xs text-muted" onClick={() => setQ(tag)}>
                  #{tag}
                </button>
              ))}
              <span className="flex-1" />
              <button className="min-h-11 px-2 text-sm" onClick={() => s.update('takeaway', t.id, { pinned: !t.pinned })} aria-label={t.pinned ? 'Unpin' : 'Pin'}>
                <Icon name={t.pinned ? 'Pin' : 'PinOff'} className={t.pinned ? 'text-accent' : 'text-muted'} />
              </button>
              <button className="min-h-11 px-2 text-sm text-muted" onClick={() => s.remove('takeaway', t.id, { label: 'Takeaway removed' })} aria-label="Remove">
                ✕
              </button>
            </div>
          </li>
        ))}
      </ul>
    </Fold>
  );
}

function LearnList() {
  const items = useList('learnItem');
  const [text, setText] = useState('');
  const [kind, setKind] = useState('learn');
  const s = useStore.getState();
  const col = (k, title) => (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-2 flex flex-col gap-1">
        {items
          .filter((i) => i.kind === k)
          .map((i) => (
            <li key={i.id} className="flex items-center gap-2">
              <Tick checked={!!i.done} onChange={(e) => s.update('learnItem', i.id, { done: e.target.checked })} aria-label={`Done: ${i.text}`} />
              <span className={`flex-1 ${i.done ? 'text-muted' : ''}`}>{i.text}</span>
              <button className="min-h-11 min-w-11 px-2 text-muted" onClick={() => s.remove('learnItem', i.id, { label: 'Removed' })} aria-label="Remove">
                ✕
              </button>
            </li>
          ))}
      </ul>
    </div>
  );
  return (
    <Fold name="goals-learn" title="Learn to do · Learn to NOT do" summary={`${items.filter((i) => !i.done).length} still on the list. Tap to open.`}>
      <div className="grid gap-4 md:grid-cols-2">
        {col('learn', 'Learn to do')}
        {col('refrain', 'Learn to NOT do')}
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          s.add('learnItem', { kind, text: text.trim(), done: false });
          setText('');
        }}
      >
        <select className={`${inputClass} w-36`} value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Which list">
          <option value="learn">Learn to do</option>
          <option value="refrain">NOT do</option>
        </select>
        <input className={inputClass} value={text} onChange={(e) => setText(e.target.value)} placeholder="Add one" aria-label="New item" />
        <Button type="submit" variant="soft">
          Add
        </Button>
      </form>
    </Fold>
  );
}

export default function GoalsBoard() {
  const goals = useList('goal');
  const year = new Date().getFullYear();
  const [adding, setAdding] = useState(false);
  const overall = useList('goalChangeLog').filter((c) => !c.goalId);
  const thisYear = goals.filter((g) => Number(g.year || year) === year);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-3xl text-[color:var(--shell-text)]">{year} Goals</h2>
        <Button onClick={() => setAdding(true)}>+ New goal</Button>
      </div>
      {!thisYear.length && (
        <EmptyState title="No goals for this year yet." body="Want to write one small hope down?">
          <Button variant="soft" onClick={() => setAdding(true)}>
            Add a goal
          </Button>
        </EmptyState>
      )}
      {/* Two columns from tablet width up: life areas flow side by side, so there is less to scroll. */}
      <div className="gap-5 md:columns-2" data-testid="goals-columns">
        {[...GOAL_AREAS, ...new Set(thisYear.map((g) => g.area || 'Other').filter((a) => !GOAL_AREAS.includes(a)))].map((area) => {
          const list = thisYear.filter((g) => (g.area || 'Other') === area);
          if (!list.length) return null;
          return (
            <section key={area} className="mb-5 flex break-inside-avoid flex-col gap-4">
              <FoldHeading as="h3" name={`Goal area ${area}`} className="text-sm uppercase tracking-widest text-[color:var(--shell-muted)]" wrapClass="">
                {area}
              </FoldHeading>
              {list.map((g) => (
                <GoalCard key={g.id} goal={g} />
              ))}
            </section>
          );
        })}
      </div>
      <Card>
        <FoldHeading wrapClass="">What Changed & Why (overall)</FoldHeading>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <ChangeLogForm />
          <ul className="flex flex-col gap-2">
            {overall
              .slice()
              .reverse()
              .map((c) => (
                <li key={c.id} className="rounded-xl bg-surface-2 p-3 text-sm">
                  <p className="text-xs text-muted">{c.date}</p>
                  <p className="font-semibold">{c.whatChanged}</p>
                  {c.why && <p>Why: {c.why}</p>}
                  {c.feeling && <p>Feeling: {c.feeling}</p>}
                </li>
              ))}
          </ul>
        </div>
      </Card>
      <Takeaways />
      <LearnList />
      {adding && <GoalEditor onClose={() => setAdding(false)} />}
    </div>
  );
}
