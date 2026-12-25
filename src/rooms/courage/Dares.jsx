import { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { subDays, format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { useMore } from '../../components/ui/useMore.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ProgressRing from '../../components/ui/ProgressRing.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { toast } from '../../components/ui/toastStore.js';
import {
  DARE_TEMPLATE, OUTCOMES, XP, DARE_GOAL, outcomeLabel, dareFromIdea, daresSorted, courageStats, braveText, fearTrend,
} from '../../store/selectors/courage.js';
import { useMind, useLive, SectionTitle, IconButton, EditSheet, chip } from '../mind/shared.jsx';

const FEAR = [{ value: '', label: '—' }, ...Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))];

const dareFields = [
  { key: 'text', label: 'The dare', placeholder: DARE_TEMPLATE, hint: 'Write it as: I will try ___ regardless of the outcome.', wide: true },
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'fearBefore', label: 'Fear before (1–10)', type: 'select', options: FEAR },
  { key: 'outcome', label: 'Outcome', type: 'select', options: OUTCOMES },
  { key: 'fearAfter', label: 'How scary was it really? (1–10)', type: 'select', options: FEAR },
  { key: 'happened', label: 'Proof I survived: what happened', type: 'textarea', rows: 2 },
  { key: 'learned', label: 'What I learned', type: 'textarea', rows: 2 },
  { key: 'survived', label: "What didn't kill me", type: 'textarea', rows: 2 },
];

const forEdit = (d) => ({ ...d, fearBefore: d.fearBefore != null && d.fearBefore !== '' ? String(d.fearBefore) : '', fearAfter: d.fearAfter != null && d.fearAfter !== '' ? String(d.fearAfter) : '', outcome: d.outcome || 'inProgress' });
const toRecord = (d) => ({ ...d, text: (d.text || '').trim(), fearBefore: d.fearBefore === '' ? '' : Number(d.fearBefore), fearAfter: d.fearAfter === '' ? '' : Number(d.fearAfter) });

const CHEERS = {
  rejected: 'A gold Badge of Courage, and +10 XP. You asked, and you are still standing.',
  accepted: 'A yes! +5 for trying and a +5 bonus.',
  attempted: 'Attempted. +5 XP. That was brave.',
  started: 'Started counts as courage too. +5 XP.',
};

/** Tells her about the badge or XP when an outcome changes. */
function cheer(before, after) {
  if (after && after !== before && CHEERS[after]) toast({ message: CHEERS[after] });
}

const newDare = (today, text = '') => ({ new: true, text, date: today, fearBefore: '', outcome: 'inProgress', fearAfter: '', happened: '', learned: '', survived: '' });

function Counter({ stats, onNew, onCheck }) {
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative grid place-items-center">
          <ProgressRing value={stats.levelProgress} size={104} stroke={8} label={`Courage level ${stats.level}, ${Math.round(stats.levelProgress * 100)}% of the way to the next`} />
          <span className="absolute flex flex-col items-center leading-tight" aria-hidden="true">
            <span className="text-xs uppercase tracking-widest text-muted">Level</span>
            <span className="font-heading text-3xl">{stats.level}</span>
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-heading text-3xl">{braveText(stats.brave)}</p>
          <p className="text-sm text-muted">
            on the way to {DARE_GOAL.toLocaleString('en-US')} · {stats.xp} XP · {stats.toNext} XP to level {stats.level + 1}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label="Brave things toward 1000" aria-valuemin={0} aria-valuemax={DARE_GOAL} aria-valuenow={stats.brave}>
            <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${Math.min(100, (stats.brave / DARE_GOAL) * 100)}%` }} />
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={onNew}>
          <Icon name="Flame" size={16} /> Write a dare
        </Button>
        <Button variant="soft" onClick={onCheck}>
          <Icon name="Gauge" size={16} /> Perfectionism check
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted">
        Rejected earns +{XP.rejected} XP and a gold Badge of Courage. Accepted is +5 with a +5 bonus. Attempted or started: +{XP.attempted}.
      </p>
    </Card>
  );
}

function DareCard({ d, onEdit }) {
  const done = d.outcome && d.outcome !== 'inProgress';
  return (
    <li className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-widest text-muted">{d.date ? format(parseISO(d.date), 'EEE d MMM yyyy') : 'Undated'}</p>
          <p className="font-heading text-xl">{d.text || 'A dare without words yet'}</p>
        </div>
        {d.outcome === 'rejected' && <Icon name="Award" size={22} className="mt-1 text-accent" />}
        <IconButton icon="Pencil" label={`Edit dare: ${d.text || 'untitled'}`} onClick={onEdit} />
      </div>
      <div className="flex flex-wrap items-center gap-1 text-xs">
        <span className={`rounded-full px-2.5 py-1 font-semibold ${done ? 'bg-accent text-accent-ink' : 'bg-surface'}`}>{outcomeLabel(d.outcome)}</span>
        {d.fearBefore !== '' && d.fearBefore != null && <span className="rounded-full border border-line px-2.5 py-1">Fear before {d.fearBefore}</span>}
        {d.fearAfter !== '' && d.fearAfter != null && <span className="rounded-full border border-line px-2.5 py-1">After {d.fearAfter}</span>}
      </div>
      {(d.happened || d.learned || d.survived) && (
        <div className="flex flex-col gap-1 text-sm">
          {d.happened && <p><strong>What happened:</strong> {d.happened}</p>}
          {d.learned && <p><strong>What I learned:</strong> {d.learned}</p>}
          {d.survived && <p><strong>What didn't kill me:</strong> {d.survived}</p>}
        </div>
      )}
      {!done && (
        <Button variant="soft" className="self-start" onClick={onEdit}>
          How did it go?
        </Button>
      )}
    </li>
  );
}

function Diary({ dares, onEdit, today }) {
  const [filter, setFilter] = useState('all');
  const list = dares.filter((d) => filter === 'all' || (d.outcome || 'inProgress') === filter);
  const [shown, more] = useMore(list);
  const weekAgo = format(subDays(parseISO(today), 6), 'yyyy-MM-dd');
  const thisWeek = dares.some((d) => d.date >= weekAgo);
  return (
    <Card>
      <SectionTitle icon="BookMarked" sub="The 1000 Rejections Diary. Every no is proof you asked.">
        The diary
      </SectionTitle>
      {!thisWeek && dares.length > 0 && <p className="mb-3 rounded-2xl bg-surface-2 p-3 text-sm">Nothing dared this week yet. Want to pick one small brave thing?</p>}
      <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Show dares by outcome">
        {[{ value: 'all', label: 'All' }, ...OUTCOMES].map((o) => (
          <button key={o.value} type="button" aria-pressed={filter === o.value} onClick={() => setFilter(o.value)} className={chip(filter === o.value)}>
            {o.label}
          </button>
        ))}
      </div>
      {!dares.length && <p className="text-sm text-muted">Nothing here yet. Want to write one small brave thing? An idea from the library below is a gentle start.</p>}
      {dares.length > 0 && !list.length && <p className="text-sm text-muted">None with this outcome yet.</p>}
      <ul className="grid gap-3 md:grid-cols-2">
        {shown.map((d) => (
          <DareCard key={d.id} d={d} onEdit={() => onEdit(d)} />
        ))}
      </ul>
      {more}
    </Card>
  );
}

function FearChart({ collections }) {
  const t = useMemo(() => fearTrend(collections), [collections]);
  const many = t.points.length > 60; // a long line reads better without dots, and draws at once
  return (
    <Card>
      <SectionTitle icon="TrendingUp" sub="Fear before, and how scary it really was after.">
        Fear meter
      </SectionTitle>
      {t.points.length ? (
        <>
          <p className="mb-2 text-sm">
            Fear before averaged <strong>{t.avgBefore}</strong>. The reality after: <strong>{t.avgAfter}</strong>.{' '}
            {t.smaller > 0 && `In ${t.smaller} of ${t.points.length}, the fear was bigger than what happened.`}
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer>
              <LineChart data={t.points} margin={{ left: -20, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} tickLine={false} />
                <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} />
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' }} />
                <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text)' }} />
                <Line type="monotone" dataKey="before" name="Fear before" stroke="var(--accent)" strokeWidth={2} dot={many ? false : { r: 4 }} isAnimationActive={!many} />
                <Line type="monotone" dataKey="after" name="Reality after" stroke="var(--muted)" strokeWidth={2} strokeDasharray="5 4" dot={many ? false : { r: 4 }} isAnimationActive={!many} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      ) : (
        <p className="text-sm text-muted">Rate the fear before a dare and again after. Over time this shows how often the fear was bigger than the reality.</p>
      )}
    </Card>
  );
}

function BadgeWall({ badges }) {
  return (
    <Card>
      <SectionTitle icon="Award" sub="One gold Badge of Courage for every rejection. Each one means you asked.">
        Wall of courage
      </SectionTitle>
      {badges.length ? (
        <ul className="flex flex-wrap gap-2">
          {badges.map((b) => (
            <li key={b.id} title={b.text} className="flex w-20 flex-col items-center gap-1 rounded-2xl bg-surface-2 p-2 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-ink">
                <Icon name="Award" size={26} />
              </span>
              <span className="text-xs text-muted">{b.date ? format(parseISO(b.date), 'd MMM') : ''}</span>
              <span className="sr-only">{b.text}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Your first "no" earns your first gold badge. Here, a rejection is a win.</p>
      )}
    </Card>
  );
}

const ideaFields = [
  { key: 'text', label: 'I will try to…', wide: true },
  { key: 'area', label: 'Area' },
];

function Ideas({ onDare }) {
  const { collections } = useMind();
  const ideas = useLive(collections, 'dareIdea');
  const [editing, setEditing] = useState(null);
  return (
    <Card>
      <SectionTitle
        icon="Lightbulb"
        sub="Borrow one when you can't think of a dare. Edit them to fit your life."
        action={
          <Button variant="soft" onClick={() => setEditing({ new: true, text: '', area: '', order: Date.now() })}>
            <Icon name="Plus" size={16} /> Add
          </Button>
        }
      >
        Dare ideas
      </SectionTitle>
      {!ideas.length && <p className="text-sm text-muted">Nothing here yet. Add one brave thing you keep putting off.</p>}
      <ul className="flex flex-col gap-2">
        {ideas.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-surface-2 px-3 py-1">
            <span className="min-w-0 flex-1 py-2">
              {i.text}
              {i.area && <span className="ml-2 text-xs text-muted">{i.area}</span>}
            </span>
            <Button variant="ghost" className="px-3" onClick={() => onDare(dareFromIdea(i.text))}>
              Dare this
            </Button>
            <IconButton icon="Pencil" label={`Edit idea: ${i.text}`} onClick={() => setEditing(i)} />
          </li>
        ))}
      </ul>
      <EditSheet collection="dareIdea" editing={editing} onClose={() => setEditing(null)} fields={ideaFields} title={editing?.new ? 'Add a dare idea' : 'Edit idea'} removeLabel="Idea removed" />
    </Card>
  );
}

const CHECK = [
  ['useful', 'Is this good enough to be useful?'],
  ['seventy', "What's the 70% version?"],
  ['friend', 'What would I tell a friend?'],
];

function PerfectionismCheck({ onClose, onDare }) {
  const [a, setA] = useState({});
  return (
    <Modal open onClose={onClose} title="Perfectionism check" variant="sheet">
      <p className="mb-3 text-sm text-muted">Stuck polishing? Three slow questions. Nothing here is saved unless you make it a dare.</p>
      <div className="flex flex-col gap-3">
        {CHECK.map(([k, q]) => (
          <label key={k} className="flex flex-col gap-1 text-sm font-semibold">
            {q}
            <textarea rows={2} className={`${inputClass} font-normal`} value={a[k] || ''} onChange={(e) => setA((x) => ({ ...x, [k]: e.target.value }))} />
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => onDare(a.seventy?.trim() ? dareFromIdea(a.seventy) : '')}>Make the 70% version my dare</Button>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted">Done is a kindness to future you.</p>
    </Modal>
  );
}

export default function Dares() {
  const { collections, today } = useMind();
  const dares = useMemo(() => daresSorted(collections), [collections]);
  const stats = useMemo(() => courageStats(collections), [collections]);
  const [editing, setEditing] = useState(null);
  const [checking, setChecking] = useState(false);
  const startDare = (text) => {
    setChecking(false);
    setEditing(newDare(today, text));
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Counter stats={stats} onNew={() => startDare('')} onCheck={() => setChecking(true)} />
      <Diary dares={dares} today={today} onEdit={(d) => setEditing(forEdit(d))} />
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <FearChart collections={collections} />
        <BadgeWall badges={stats.badges} />
      </div>
      <Ideas onDare={startDare} />
      {checking && <PerfectionismCheck onClose={() => setChecking(false)} onDare={startDare} />}
      <EditSheet
        collection="dare"
        editing={editing}
        onClose={() => setEditing(null)}
        fields={dareFields}
        title={editing?.new ? 'Write a dare' : 'Update the dare'}
        toRecord={toRecord}
        onSaved={(saved) => cheer(editing?.new ? 'inProgress' : editing?.outcome, saved.outcome)}
        removeLabel="Dare removed"
      />
    </div>
  );
}
