import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { VALUE_SUGGESTIONS } from '../../data/seed/courage.js';
import { MAX_VALUES, valuesRanked, valueCriteria, decisionsByStatus, judgmentTrust, matrixRows } from '../../store/selectors/courage.js';
import { useMind, SectionTitle, IconButton } from '../mind/shared.jsx';
import UmbrellaCheck from './UmbrellaCheck.jsx';

/** Keeps ranks 1..n in the order given. */
function rerank(list) {
  const s = useStore.getState();
  list.forEach((v, i) => v.rank !== i + 1 && s.update('value', v.id, { rank: i + 1 }));
}

export function ValuesCompass({ values }) {
  const [custom, setCustom] = useState('');
  const s = useStore.getState;
  const full = values.length >= MAX_VALUES;
  const have = new Set(values.map((v) => v.name.toLowerCase()));
  const addValue = (name) => {
    const n = name.trim();
    if (!n || full || have.has(n.toLowerCase())) return;
    s().add('value', { name: n, rank: values.length + 1 });
  };
  const move = (i, dir) => {
    const next = [...values];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    rerank(next);
  };
  return (
    <Card>
      <SectionTitle icon="Compass" sub={`Rank your top ${MAX_VALUES} once. Every new decision is scored against them, and the first counts most.`}>
        Values compass
      </SectionTitle>
      {values.length > 0 && (
        <ol className="mb-3 flex flex-col gap-2">
          {values.map((v, i) => (
            <li key={v.id} className="flex items-center gap-1 rounded-2xl bg-surface-2 py-1 pl-3 pr-1">
              <span className="w-6 font-heading text-xl text-accent">{i + 1}</span>
              <span className="min-w-0 flex-1 font-semibold">{v.name}</span>
              {i > 0 && <IconButton icon="ArrowUp" label={`Move ${v.name} up`} onClick={() => move(i, -1)} />}
              {i < values.length - 1 && <IconButton icon="ArrowDown" label={`Move ${v.name} down`} onClick={() => move(i, 1)} />}
              <IconButton
                icon="X"
                label={`Remove ${v.name}`}
                onClick={() => {
                  s().remove('value', v.id, { label: `${v.name} removed` });
                  rerank(values.filter((x) => x.id !== v.id));
                }}
              />
            </li>
          ))}
        </ol>
      )}
      {full ? (
        <p className="text-sm text-muted">Your five are set. Reorder them any time life shifts.</p>
      ) : (
        <>
          <p className="mb-2 text-sm">{values.length ? `Pick ${MAX_VALUES - values.length} more.` : 'Nothing chosen yet. Tap the ones that feel most like you.'}</p>
          <div className="mb-2 flex flex-wrap gap-1" role="group" aria-label="Value suggestions">
            {VALUE_SUGGESTIONS.filter((n) => !have.has(n.toLowerCase())).map((n) => (
              <button key={n} type="button" onClick={() => addValue(n)} className="min-h-11 rounded-full bg-surface-2 px-3 text-sm hover:bg-line">
                {n}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              addValue(custom);
              setCustom('');
            }}
          >
            <label htmlFor="own-value" className="sr-only">
              A value in your own words
            </label>
            <input id="own-value" className={`${inputClass} min-w-0 flex-1`} placeholder="Or your own word" value={custom} onChange={(e) => setCustom(e.target.value)} />
            <Button type="submit" variant="soft">
              Add
            </Button>
          </form>
        </>
      )}
    </Card>
  );
}

function DecisionRow({ d, today }) {
  const rows = matrixRows(d).filter((r) => r.overall != null).sort((a, b) => b.overall - a.overall);
  const lead = rows[0];
  const due = d.reviewOn && d.reviewOn <= today && !d.turnedOut && !d.actual;
  return (
    <li>
      <Link to={`/courage/decisions/${d.id}`} className="flex min-h-11 flex-col gap-1 rounded-2xl bg-surface-2 p-4 hover:bg-line">
        <span className="text-xs uppercase tracking-widest text-muted">{d.date ? format(parseISO(d.date), 'd MMM yyyy') : ''}</span>
        <span className="font-heading text-xl">{d.title || 'A decision'}</span>
        <span className="flex flex-wrap gap-1 text-xs">
          {d.door === 'two' && <span className="rounded-full border border-line px-2.5 py-1">Two-way door</span>}
          {d.door === 'one' && <span className="rounded-full border border-line px-2.5 py-1">One-way door</span>}
          {lead && <span className="rounded-full border border-line px-2.5 py-1">Leaning: {lead.name} · {lead.overall}</span>}
          {d.reviewOn && !d.turnedOut && <span className={`rounded-full px-2.5 py-1 ${due ? 'bg-accent font-semibold text-accent-ink' : 'border border-line'}`}>Look back {due ? 'now' : format(parseISO(d.reviewOn), 'd MMM yyyy')}</span>}
        </span>
      </Link>
    </li>
  );
}

const GROUPS = [
  ['open', 'Still deciding', 'Nothing open right now. A calm desk.'],
  ['decided', 'Decided, waiting to look back', 'When you decide, it waits here for its three-month look back.'],
  ['reviewed', 'Looked back on', 'Your looked-back decisions will gather here, and your trust in yourself with them.'],
];

export default function DecisionDesk() {
  const { collections, today } = useMind();
  const values = useMemo(() => valuesRanked(collections), [collections]);
  const groups = useMemo(() => decisionsByStatus(collections, today), [collections, today]);
  const trust = useMemo(() => judgmentTrust(collections), [collections]);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const navigate = useNavigate();
  const create = (e) => {
    e.preventDefault();
    const d = useStore.getState().add('decision', { title: title.trim(), date: today, options: [], criteria: valueCriteria(values), scores: {} });
    setAdding(false);
    setTitle('');
    navigate(`/courage/decisions/${d.id}`);
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <ValuesCompass values={values} />
      {groups.due.length > 0 && (
        <Card>
          <SectionTitle icon="History" sub="Three months have passed. What actually happened?">
            Ready to look back
          </SectionTitle>
          <ul className="grid gap-3 md:grid-cols-2">
            {groups.due.map((d) => (
              <DecisionRow key={d.id} d={d} today={today} />
            ))}
          </ul>
        </Card>
      )}
      <Card>
        <SectionTitle
          icon="Scale"
          sub="For when you're torn. Weigh it, feel it through, pray on it, and write down what you expect."
          action={
            <Button onClick={() => setAdding(true)}>
              <Icon name="Plus" size={16} /> New decision
            </Button>
          }
        >
          Decision Desk
        </SectionTitle>
        {trust.reviewed > 0 && (
          <p className="mb-3 rounded-2xl bg-surface-2 p-3 text-sm">
            <Icon name="ShieldCheck" size={16} className="mr-1 text-accent" />
            You've looked back on {trust.reviewed} decision{trust.reviewed === 1 ? '' : 's'}. {trust.kind} turned out as well as you hoped, or okay in a different way. Your judgment is more trustworthy than your worry says.
          </p>
        )}
        {GROUPS.map(([key, label, empty]) => (
          <div key={key} className="mb-4 last:mb-0">
            <h3 className="mb-2 text-sm font-semibold">
              {label} <span className="text-muted">· {groups[key].length}</span>
            </h3>
            {groups[key].length ? (
              <ul className="grid gap-3 md:grid-cols-2">
                {groups[key].map((d) => (
                  <DecisionRow key={d.id} d={d} today={today} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">{empty}</p>
            )}
          </div>
        ))}
      </Card>
      <UmbrellaCheck />
      {adding && (
        <Modal open onClose={() => setAdding(false)} title="A new decision" variant="sheet">
          <form onSubmit={create} className="flex flex-col gap-3">
            <label htmlFor="decision-title" className="text-sm font-semibold">
              What are you deciding?
            </label>
            <input id="decision-title" className={inputClass} value={title} placeholder="e.g. Which programme to apply to first" onChange={(e) => setTitle(e.target.value)} autoFocus />
            <p className="text-xs text-muted">{values.length ? `Your ${values.length} values come in as the first criteria.` : 'Tip: set your values compass first, and every decision is scored against them.'}</p>
            <div className="flex gap-2">
              <Button type="submit">Start</Button>
              <Button variant="ghost" onClick={() => setAdding(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
