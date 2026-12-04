import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { VERIFY_NOTE } from '../../data/seed/duas.js';
import { matrixRows, DOORS, TURNED_OUT, reviewDateFor } from '../../store/selectors/courage.js';
import { useMind, SectionTitle, IconButton, chip } from '../mind/shared.jsx';

const newId = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const SCORE = ['', '1', '2', '3', '4', '5'];

/** A text box that saves when she leaves it. */
function Note({ d, k, label, prompt, rows = 3 }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold">
      {label}
      {prompt && <span className="font-normal text-muted">{prompt}</span>}
      <textarea
        key={`${d.id}-${k}`}
        rows={rows}
        className={`${inputClass} font-normal`}
        defaultValue={d[k] || ''}
        onBlur={(e) => e.target.value !== (d[k] || '') && useStore.getState().update('decision', d.id, { [k]: e.target.value })}
      />
    </label>
  );
}

function AddLine({ label, placeholder, onAdd }) {
  const [v, setV] = useState('');
  const id = `add-${label.replace(/\s+/g, '-').toLowerCase()}`;
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!v.trim()) return;
        onAdd(v.trim());
        setV('');
      }}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input id={id} className={`${inputClass} min-w-0 flex-1`} placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} />
      <Button type="submit" variant="soft">
        Add
      </Button>
    </form>
  );
}

function Matrix({ d }) {
  const s = useStore.getState;
  const save = (patch) => s().update('decision', d.id, patch);
  const options = d.options || [];
  const criteria = d.criteria || [];
  const rows = useMemo(() => matrixRows(d), [d]);
  const scored = rows.filter((r) => r.overall != null);
  const lead = [...scored].sort((a, b) => b.overall - a.overall)[0];
  const setScore = (optId, critId, v) => save({ scores: { ...(d.scores || {}), [optId]: { ...(d.scores?.[optId] || {}), [critId]: v ? Number(v) : '' } } });
  return (
    <>
      <Card>
        <SectionTitle icon="Signpost" sub="Two or more paths you're choosing between.">
          Options
        </SectionTitle>
        <ul className="mb-3 flex flex-col gap-2">
          {options.map((o, i) => (
            <li key={o.id} className="flex items-center gap-1">
              <label htmlFor={`opt-${o.id}`} className="sr-only">
                Option {i + 1}
              </label>
              <input
                id={`opt-${o.id}`}
                className={`${inputClass} min-w-0 flex-1`}
                defaultValue={o.name}
                onBlur={(e) => e.target.value !== o.name && save({ options: options.map((x) => (x.id === o.id ? { ...x, name: e.target.value } : x)) })}
              />
              <IconButton icon="X" label={`Remove option ${o.name}`} onClick={() => save({ options: options.filter((x) => x.id !== o.id) })} />
            </li>
          ))}
        </ul>
        {!options.length && <p className="mb-2 text-sm text-muted">Nothing here yet. Add the first path you're weighing.</p>}
        <AddLine label="New option" placeholder="An option" onAdd={(name) => save({ options: [...options, { id: newId('o'), name }] })} />
      </Card>

      <Card>
        <SectionTitle icon="Gauge" sub="What matters here, and how much: 0 doesn't matter, 5 matters most. Your values come first.">
          Criteria and weights
        </SectionTitle>
        <ul className="mb-3 grid gap-3 sm:grid-cols-2">
          {criteria.map((c) => (
            <li key={c.id} className="flex flex-col gap-1 rounded-2xl bg-surface-2 p-3">
              <div className="flex items-center gap-2">
                {c.valueId && <Icon name="Compass" size={16} className="text-accent" />}
                <span className="min-w-0 flex-1 text-sm font-semibold">
                  {c.name}
                  {c.valueId && <span className="sr-only"> (one of your values)</span>}
                </span>
                <span className="tabular-nums text-sm text-muted">{c.weight}</span>
                <IconButton icon="X" label={`Remove ${c.name}`} onClick={() => save({ criteria: criteria.filter((x) => x.id !== c.id) })} />
              </div>
              <input
                type="range"
                min={0}
                max={5}
                step={1}
                aria-label={`How much ${c.name} matters`}
                value={c.weight}
                onChange={(e) => save({ criteria: criteria.map((x) => (x.id === c.id ? { ...x, weight: Number(e.target.value) } : x)) })}
                className="min-h-11 accent-[var(--accent)]"
              />
            </li>
          ))}
        </ul>
        {!criteria.some((c) => c.valueId) && (
          <p className="mb-2 text-sm text-muted">
            Your values compass isn't in this one. <Link to="/courage/decisions" className="underline underline-offset-4">Set your values</Link> and new decisions will start with them.
          </p>
        )}
        <AddLine label="New criterion" placeholder="Something else that matters (e.g. cost)" onAdd={(name) => save({ criteria: [...criteria, { id: newId('c'), name, weight: 3 }] })} />
      </Card>

      {options.length > 0 && criteria.length > 0 && (
        <Card>
          <SectionTitle icon="Scale" sub="Score each option from 1 to 5 on each thing.">
            Weighted decision matrix
          </SectionTitle>
          <div className="grid gap-3 md:grid-cols-2">
            {options.map((o) => (
              <fieldset key={o.id} className="rounded-2xl bg-surface-2 p-3">
                <legend className="px-1 font-heading text-lg">{o.name || 'Option'}</legend>
                <div className="flex flex-col gap-1">
                  {criteria.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-sm">
                      <span className="min-w-0 flex-1">{c.name}</span>
                      <select aria-label={`${o.name}: ${c.name}`} className={`${inputClass} !w-20 shrink-0`} value={String(d.scores?.[o.id]?.[c.id] ?? '')} onChange={(e) => setScore(o.id, c.id, e.target.value)}>
                        {SCORE.map((v) => (
                          <option key={v} value={v}>
                            {v || '—'}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
                <p className="mt-2 text-sm">
                  Score: <strong>{rows.find((r) => r.id === o.id)?.overall ?? '—'}</strong>
                  {rows.find((r) => r.id === o.id)?.values != null && <span className="text-muted"> · values {rows.find((r) => r.id === o.id).values}</span>}
                </p>
              </fieldset>
            ))}
          </div>
          {scored.length > 0 && (
            <>
              <p className="mt-4 text-sm">
                Leaning: <strong>{lead.name}</strong>, {lead.overall} out of 100.
              </p>
              <div className="mt-2 w-full" style={{ height: Math.max(140, scored.length * 64 + 40) }}>
                <ResponsiveContainer>
                  <BarChart data={scored} layout="vertical" margin={{ left: 0, right: 16, top: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} stroke="var(--muted)" fontSize={12} tickLine={false} />
                    <YAxis type="category" dataKey="name" width={96} stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip cursor={{ fill: 'var(--surface-2)' }} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' }} />
                    <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text)' }} />
                    <Bar dataKey="overall" name="Overall" fill="var(--accent)" radius={[0, 6, 6, 0]} />
                    <Bar dataKey="values" name="Values only" fill="var(--muted)" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
          <p className="mt-2 text-xs text-muted">A thinking aid, not a verdict. Your heart and your istikhara get a say too.</p>
        </Card>
      )}
    </>
  );
}

function Door({ d, today }) {
  const save = (patch) => useStore.getState().update('decision', d.id, patch);
  return (
    <Card>
      <SectionTitle icon={d.door === 'one' ? 'DoorClosed' : 'DoorOpen'} sub="Can you undo it if it doesn't fit?">
        Reversible or not?
      </SectionTitle>
      <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Reversible or not">
        {DOORS.map((o) => (
          <button key={o.value} type="button" aria-pressed={(d.door || '') === o.value} onClick={() => save({ door: o.value })} className={`${chip((d.door || '') === o.value)} max-w-full py-2 text-left`}>
            {o.label}
          </button>
        ))}
      </div>
      {d.door === 'two' && (
        <div className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-3 text-sm">
          <p>
            <strong>Just try it.</strong> A two-way door can be walked back through. Pick a day to look back and see how it feels.
          </p>
          <label className="flex flex-wrap items-center gap-2 font-semibold">
            Look back on
            <input type="date" className={`${inputClass} !w-auto`} value={d.reviewOn || ''} min={today} onChange={(e) => save({ reviewOn: e.target.value })} />
          </label>
        </div>
      )}
      {d.door === 'one' && (
        <p className="rounded-2xl bg-surface-2 p-3 text-sm">
          <strong>Give this one more time.</strong> Sleep on it, talk it through with someone you trust, and pray istikhara. There's no rush to a door you can't come back through.
        </p>
      )}
    </Card>
  );
}

function Istikhara({ d, dua, today }) {
  const save = (patch) => useStore.getState().update('decision', d.id, patch);
  return (
    <Card>
      <SectionTitle icon="HandHeart" sub="Ask the One who knows what you don't. Then notice how your heart settles.">
        Istikhara
      </SectionTitle>
      {dua && (
        <details className="mb-3 rounded-2xl bg-surface-2 p-3">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">The istikhara du'a</summary>
          <p className="font-arabic text-2xl leading-loose" lang="ar" dir="rtl">
            {dua.arabic}
          </p>
          <p className="mt-2 text-sm italic">{dua.transliteration}</p>
          <p className="mt-2 text-sm">{dua.meaning}</p>
          <p className="mt-2 text-xs text-muted">{[dua.source, VERIFY_NOTE].filter(Boolean).join(' · ')}</p>
        </details>
      )}
      <label className="mb-3 flex min-h-11 items-center gap-2 text-sm font-semibold">
        <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!d.istikharaOn} onChange={(e) => save({ istikharaOn: e.target.checked ? today : '' })} />
        I prayed istikhara{d.istikharaOn ? ` (${format(parseISO(d.istikharaOn), 'd MMM')})` : ''}
      </label>
      <Note d={d} k="istikharaFeeling" label="How I feel after" prompt="Lighter, heavier, clearer? Write it gently." rows={2} />
      <Link to="/faith/duas?q=istikhara" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">
        Open it in the Faith du'a bank
      </Link>
    </Card>
  );
}

function Journal({ d, today }) {
  const save = (patch) => useStore.getState().update('decision', d.id, patch);
  const decided = !!d.decidedOn;
  return (
    <Card>
      <SectionTitle icon="BookMarked" sub="Write what you expect now. In three months, see what really happened. Over time, this is how you learn to trust yourself.">
        Decision journal
      </SectionTitle>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          What I chose
          <select className={inputClass} value={d.chosen || ''} onChange={(e) => save({ chosen: e.target.value })}>
            <option value="">Not yet</option>
            {(d.options || []).map((o) => (
              <option key={o.id} value={o.id}>
                {o.name || 'Option'}
              </option>
            ))}
          </select>
        </label>
        <Note d={d} k="expected" label="What I expect will happen" rows={2} />
      </div>
      {!decided ? (
        <Button className="mt-3" onClick={() => save({ decidedOn: today, reviewOn: d.reviewOn || reviewDateFor(today) })}>
          <Icon name="Check" size={16} /> I've decided
        </Button>
      ) : (
        <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            Decided on {format(parseISO(d.decidedOn), 'd MMM yyyy')}. Look back on
            <input type="date" aria-label="Look back on" className={`${inputClass} !w-auto`} value={d.reviewOn || ''} onChange={(e) => save({ reviewOn: e.target.value })} />
          </p>
          <Note d={d} k="actual" label="What actually happened" prompt="No grading. Just notice." />
          <label className="flex flex-col gap-1 text-sm font-semibold">
            How it turned out
            <select className={inputClass} value={d.turnedOut || ''} onChange={(e) => save({ turnedOut: e.target.value })}>
              {TURNED_OUT.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <Button variant="quiet" className="self-start" onClick={() => save({ decidedOn: '' })}>
            Still deciding after all
          </Button>
        </div>
      )}
    </Card>
  );
}

export default function DecisionDetail() {
  const { id } = useParams();
  const { collections, today } = useMind();
  const navigate = useNavigate();
  const d = collections.decision?.[id];
  const dua = useMemo(() => Object.values(collections.dua || {}).find((x) => x.seedKey === 'istikhara' && !x.deletedAt), [collections]);
  if (!d || d.deletedAt) {
    return (
      <Card>
        <p className="text-sm">This decision isn't here anymore. If you removed it, you can bring it back from Recently removed in Settings.</p>
        <Link to="/courage/decisions" className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Back to the Decision Desk
        </Link>
      </Card>
    );
  }
  const save = (patch) => useStore.getState().update('decision', d.id, patch);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card>
        <Link to="/courage/decisions" className="mb-2 flex w-fit min-h-11 items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline">
          <Icon name="ChevronLeft" size={16} /> Decision Desk
        </Link>
        <label htmlFor="decision-name" className="block text-xs uppercase tracking-widest text-muted">
          The decision{d.date ? ` · ${format(parseISO(d.date), 'd MMM yyyy')}` : ''}
        </label>
        <textarea key={d.id} id="decision-name" rows={2} className={`${inputClass} mt-1 resize-none font-heading text-2xl leading-snug`} defaultValue={d.title} placeholder="What are you deciding?" onBlur={(e) => e.target.value !== d.title && save({ title: e.target.value })} />
      </Card>
      <Matrix d={d} />
      <Card>
        <SectionTitle icon="Hourglass" sub="Feel it through, slowly. There are no wrong answers here.">
          10 / 10 / 10 and regret
        </SectionTitle>
        <div className="grid gap-3 md:grid-cols-3">
          <Note d={d} k="tenMinutes" label="In 10 minutes" prompt="How will I feel right after choosing?" rows={2} />
          <Note d={d} k="tenMonths" label="In 10 months" prompt="What will my days look like?" rows={2} />
          <Note d={d} k="tenYears" label="In 10 years" prompt="Will this still matter? How?" rows={2} />
        </div>
        <div className="mt-3">
          <Note d={d} k="regret" label="Regret minimisation" prompt="At 80, which choice would I regret not trying?" rows={2} />
        </div>
      </Card>
      <Door d={d} today={today} />
      <Istikhara d={d} dua={dua} today={today} />
      <Journal d={d} today={today} />
      <Button
        variant="quiet"
        className="self-start"
        onClick={() => {
          useStore.getState().remove('decision', d.id, { label: 'Decision removed' });
          navigate('/courage/decisions');
        }}
      >
        Remove this decision
      </Button>
    </div>
  );
}
