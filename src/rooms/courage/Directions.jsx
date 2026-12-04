import { useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { DIRECTION_SUGGESTIONS } from '../../data/seed/courage.js';
import { DIRECTION_STATUSES } from '../../store/selectors/courage.js';
import { useMind, useLive, SectionTitle, IconButton, EditSheet, Countdown, chip } from '../mind/shared.jsx';

const fields = [
  { key: 'title', label: 'The path', wide: true },
  { key: 'status', label: 'Where I am with it', type: 'select', options: DIRECTION_STATUSES },
  { key: 'decideBy', label: 'Decide by', type: 'date', hint: 'Within 14 days, it shows in Today’s Do First.' },
  { key: 'pros', label: 'Pros', type: 'textarea' },
  { key: 'cons', label: 'Cons', type: 'textarea' },
  { key: 'nextTest', label: 'Next small test', type: 'textarea', rows: 2, placeholder: 'One small, low-risk way to find out more' },
  { key: 'notes', label: 'Notes', type: 'textarea', rows: 2 },
];

const blank = (title = '') => ({ new: true, title, status: 'Exploring', decideBy: '', pros: '', cons: '', nextTest: '', notes: '', order: Date.now() });
const lines = (t) => String(t || '').split('\n').map((x) => x.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);

export default function Directions() {
  const { collections, today } = useMind();
  const all = useLive(collections, 'lifeDirection');
  const [editing, setEditing] = useState(null);
  const [status, setStatus] = useState('all');
  const list = all.filter((d) => status === 'all' || d.status === status);
  const have = new Set(all.map((d) => (d.title || '').toLowerCase()));
  const ideas = DIRECTION_SUGGESTIONS.filter((t) => !have.has(t.toLowerCase()));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card>
        <SectionTitle
          icon="Signpost"
          sub="Possible paths, side by side. Each gets pros, cons, one small test and a day to decide."
          action={
            <Button variant="soft" onClick={() => setEditing(blank())}>
              <Icon name="Plus" size={16} /> Add a path
            </Button>
          }
        >
          Life directions
        </SectionTitle>
        {ideas.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-1 text-sm">
            <span className="mr-1 text-muted">Start with:</span>
            {ideas.map((t) => (
              <button key={t} type="button" onClick={() => setEditing(blank(t))} className="min-h-11 rounded-full bg-surface-2 px-3 hover:bg-line">
                {t}
              </button>
            ))}
          </div>
        )}
        <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Where I am with it">
          {['all', ...DIRECTION_STATUSES].map((s) => (
            <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)} className={chip(status === s)}>
              {s === 'all' ? 'All' : s}
            </button>
          ))}
        </div>
        {!all.length && <p className="text-sm text-muted">Nothing here yet. Want to write down one path you keep wondering about?</p>}
        {all.length > 0 && !list.length && <p className="text-sm text-muted">No paths here right now.</p>}
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((d) => (
            <li key={d.id} className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs uppercase tracking-widest text-muted">{d.status}</p>
                  <p className="font-heading text-xl">{d.title || 'A path'}</p>
                </div>
                <IconButton icon="Pencil" label={`Edit ${d.title || 'path'}`} onClick={() => setEditing(d)} />
              </div>
              {d.decideBy && (
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  Decide by <Countdown date={d.decideBy} today={today} />
                </p>
              )}
              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <p className="font-semibold">Pros</p>
                  {lines(d.pros).length ? (
                    <ul className="list-disc pl-5">
                      {lines(d.pros).map((x, i) => (
                        <li key={i}>{x}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted">Not yet</p>
                  )}
                </div>
                <div>
                  <p className="font-semibold">Cons</p>
                  {lines(d.cons).length ? (
                    <ul className="list-disc pl-5">
                      {lines(d.cons).map((x, i) => (
                        <li key={i}>{x}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted">Not yet</p>
                  )}
                </div>
              </div>
              <p className="text-sm">
                <strong>Next small test:</strong> {d.nextTest || <span className="text-muted">What's one small way to find out more?</span>}
              </p>
              {d.status !== 'Chosen' && (
                <Button variant="ghost" className="self-start px-3" onClick={() => useStore.getState().update('lifeDirection', d.id, { status: 'Chosen' })}>
                  <Icon name="Check" size={16} /> This is the one
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Card>
      <p className="text-sm text-[color:var(--shell-muted)]">
        Weighing programmes? The <Link to="/mind/compass?s=compare" className="underline underline-offset-4">Master's Compass</Link> can send them to the Decision Desk.
      </p>
      <EditSheet collection="lifeDirection" editing={editing} onClose={() => setEditing(null)} fields={fields} title={editing?.new ? 'Add a path' : 'Edit path'} removeLabel="Path removed" />
    </div>
  );
}
