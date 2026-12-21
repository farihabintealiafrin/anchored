import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { VIA_STRENGTHS, MISWANTING, CONNECTION_IDEAS } from '../../data/seed/heart.js';
import { entriesOn, recentEntries, rewirements, weekOf } from '../../store/selectors/heart.js';
import { daysBetween } from '../../lib/days.js';
import { useMind, useLive, SectionTitle, IconButton, EditSheet } from '../mind/shared.jsx';

function AddLine({ id, label, placeholder, onAdd, button = 'Keep it' }) {
  const [v, setV] = useState('');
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
        {button}
      </Button>
    </form>
  );
}

const add = (date, kind, text) => useStore.getState().add('wellbeingEntry', { date, kind, text });

const lightFields = [
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'text', label: 'The moment', type: 'textarea', rows: 3, hint: 'Two or three lines is plenty.' },
  { key: 'images', label: 'A photo (optional)', type: 'images' },
];

/** Tap a good thing, warm moment or kindness to add a line or a photo. They become "small lights". */
function LightEditor({ editing, onClose }) {
  return <EditSheet collection="wellbeingEntry" editing={editing} onClose={onClose} fields={lightFields} title="A small light" removeLabel="Removed" />;
}
const editLight = (e) => ({ ...e, images: e.images || [] });
const photoMark = (e) => (e.images?.length ? <Icon name="ImageIcon" size={14} className="ml-1 inline text-muted" aria-label="has a photo" /> : null);

function Rewire() {
  const { collections, today } = useMind();
  const list = useMemo(() => rewirements(collections, today), [collections, today]);
  return (
    <Card>
      <SectionTitle icon="Sprout" sub="From The Science of Well-Being. Filled in from what you already log; nothing to enter twice.">
        Today's rewirements
      </SectionTitle>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((r) => (
          <li key={r.key} className={`flex items-center gap-2 rounded-2xl p-3 text-sm ${r.done ? 'bg-accent text-accent-ink' : 'bg-surface-2'}`}>
            <Icon name={r.done ? 'Check' : 'Sprout'} size={16} />
            <span className="flex-1">
              <span className="font-semibold">{r.label}</span>
              <span className={`block text-xs ${r.done ? '' : 'text-muted'}`}>{r.from}</span>
            </span>
            <span className="sr-only">{r.done ? 'done today' : 'not yet today'}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">Any one of these is a good day's work for the heart.</p>
    </Card>
  );
}

function GoodThings() {
  const { collections, today } = useMind();
  const good = entriesOn(collections, today, 'goodThing');
  const savour = entriesOn(collections, today, 'savouring');
  const past = recentEntries(collections, 'goodThing', 12).filter((e) => e.date !== today);
  const [editing, setEditing] = useState(null);
  return (
    <Card>
      <SectionTitle icon="Flower2" sub="Three small good things, and one warm moment to linger in.">
        3 Good Things & savouring
      </SectionTitle>
      <ol className="mb-2 flex flex-col gap-1">
        {good.map((g, i) => (
          <li key={g.id} className="flex items-center gap-2 rounded-xl bg-surface-2 pl-3 text-sm">
            <span className="text-muted">{i + 1}.</span>
            <span className="flex-1">
              {g.text}
              {photoMark(g)}
            </span>
            <IconButton icon="Pencil" label={`Add a line or photo: ${g.text}`} onClick={() => setEditing(editLight(g))} />
            <IconButton icon="X" label={`Remove: ${g.text}`} onClick={() => useStore.getState().remove('wellbeingEntry', g.id, { label: 'Removed' })} />
          </li>
        ))}
      </ol>
      {good.length < 3 ? (
        <AddLine id="good-thing" label="A good thing today" placeholder={good.length ? 'Another good thing?' : 'One good thing today?'} onAdd={(t) => add(today, 'goodThing', t)} />
      ) : (
        <p className="text-sm">Three good things today. Thank you for noticing them.</p>
      )}
      <div className="mt-4">
        <p className="mb-1 text-sm font-semibold">Savouring</p>
        {savour.map((s) => (
          <button type="button" key={s.id} onClick={() => setEditing(editLight(s))} className="mb-1 block min-h-11 w-full rounded-xl bg-surface-2 px-3 py-2 text-left text-sm italic hover:bg-line">
            {s.text}
            {photoMark(s)}
          </button>
        ))}
        <AddLine id="savouring" label="A small warm moment" placeholder="A small warm moment, e.g. a quiet cup of tea" onAdd={(t) => add(today, 'savouring', t)} />
      </div>
      {past.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Earlier good things</summary>
          <ul className="flex flex-col gap-1">
            {past.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => setEditing(editLight(p))} className="min-h-11 text-left hover:underline">
                  <span className="text-muted">{format(parseISO(p.date), 'd MMM')} · </span>
                  {p.text}
                  {photoMark(p)}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="mt-3 text-sm">
        <Link to="/heart?new=gratitude" className="font-semibold underline underline-offset-4">
          Write a gratitude letter
        </Link>{' '}
        <span className="text-muted">to someone who changed something for you.</span>
      </p>
      <p className="mt-2 text-xs text-muted">Tap any moment to add a line or a photo. They come back as small lights on heavy days.</p>
      <LightEditor editing={editing} onClose={() => setEditing(null)} />
    </Card>
  );
}

function Strengths() {
  const { collections, today } = useMind();
  const strengths = useLive(collections, 'strength');
  const week = weekOf(today);
  const checks = useLive(collections, 'strengthCheck', (a, b) => String(b.weekStart).localeCompare(String(a.weekStart)) || String(b.createdAt).localeCompare(String(a.createdAt)));
  const thisWeek = checks.filter((c) => c.weekStart === week);
  const [editing, setEditing] = useState(null);
  const [pick, setPick] = useState('');
  const [text, setText] = useState('');
  return (
    <Card>
      <SectionTitle
        icon="Star"
        sub="Your top VIA strengths. Edit them any time."
        action={
          strengths.length < 7 && (
            <Button variant="soft" onClick={() => setEditing({ new: true, name: VIA_STRENGTHS.find((v) => !strengths.some((s) => s.name === v)) || '', order: Date.now() })}>
              <Icon name="Plus" size={16} /> Strength
            </Button>
          )
        }
      >
        Signature strengths
      </SectionTitle>
      <ul className="mb-4 flex flex-wrap gap-1">
        {strengths.map((s) => (
          <li key={s.id} className="flex items-center rounded-full bg-surface-2 pl-3 text-sm">
            {s.name}
            <IconButton icon="Pencil" label={`Change ${s.name}`} onClick={() => setEditing(s)} />
          </li>
        ))}
      </ul>
      <p className="mb-2 font-heading text-xl">Use one strength in a new way this week.</p>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          useStore.getState().add('strengthCheck', { weekStart: week, date: today, strengthId: pick || strengths[0]?.id || null, text: text.trim() });
          setText('');
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Strength
          <select className={inputClass} value={pick} onChange={(e) => setPick(e.target.value)}>
            {strengths.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          How I used it
          <textarea rows={2} className={`${inputClass} font-normal`} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <Button type="submit" variant="soft" className="self-start">
          Log it
        </Button>
      </form>
      {thisWeek.length > 0 && <p className="mt-2 text-sm">This week: {thisWeek.length} new way{thisWeek.length === 1 ? '' : 's'}. Lovely.</p>}
      {checks.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 text-sm">
          {checks.slice(0, 6).map((c) => (
            <li key={c.id}>
              <span className="text-muted">
                {format(parseISO(c.date || c.weekStart), 'd MMM')} · {collections.strength?.[c.strengthId]?.name || 'A strength'}:{' '}
              </span>
              {c.text}
            </li>
          ))}
        </ul>
      )}
      <EditSheet
        collection="strength"
        editing={editing}
        onClose={() => setEditing(null)}
        fields={[{ key: 'name', label: 'Strength', type: 'select', options: [...new Set([...(editing?.name ? [editing.name] : []), ...VIA_STRENGTHS])] }]}
        title={editing?.new ? 'Add a strength' : 'Change strength'}
        removeLabel="Strength removed"
      />
    </Card>
  );
}

function Connection() {
  const { collections, today } = useMind();
  const day = Object.values(collections.dayLog || {}).find((d) => d.date === today && !d.deletedAt) || {};
  const low = day.mode === 'periodLowEnergy' || (day.energy && day.energy <= 2);
  const idea = CONNECTION_IDEAS[Math.abs(daysBetween('2024-01-01', today)) % CONNECTION_IDEAS.length];
  const rec = Object.values(collections.connectionNudge || {}).find((c) => c.date === today && !c.deletedAt);
  const s = useStore.getState;
  const set = (patch) => (rec ? s().update('connectionNudge', rec.id, patch) : s().add('connectionNudge', { date: today, text: idea, ...patch }));
  return (
    <Card className={low ? 'ring-1 ring-[var(--accent)]' : ''}>
      <SectionTitle icon="HandHeart" sub={low ? 'A low-energy day. One tiny reach-out is plenty.' : 'One tiny reach-out a day keeps us close.'}>
        Connection check-in
      </SectionTitle>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!rec?.done} onChange={(e) => set({ done: e.target.checked })} />
        <span className="font-heading text-xl">{rec?.text || idea}</span>
      </label>
    </Card>
  );
}

function Kindness() {
  const { collections, today } = useMind();
  const list = recentEntries(collections, 'kindness', 8);
  const [editing, setEditing] = useState(null);
  return (
    <Card>
      <SectionTitle icon="Heart" sub="Small kindnesses, given or noticed.">
        Acts of kindness
      </SectionTitle>
      <AddLine id="kindness" label="An act of kindness" placeholder="What kindness happened today?" onAdd={(t) => add(today, 'kindness', t)} />
      {list.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-1 text-sm">
          {list.map((k) => (
            <li key={k.id}>
              <button type="button" onClick={() => setEditing(editLight(k))} className="min-h-11 text-left hover:underline">
                <span className="text-muted">{format(parseISO(k.date), 'd MMM')} · </span>
                {k.text}
                {photoMark(k)}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">Nothing here yet. Even holding a door counts.</p>
      )}
      <LightEditor editing={editing} onClose={() => setEditing(null)} />
    </Card>
  );
}

export default function Wellbeing() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Rewire />
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <GoodThings />
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <p className="flex items-start gap-2">
              <Icon name="Lightbulb" size={20} className="mt-1 text-accent" />
              <span>
                <span className="block text-xs uppercase tracking-widest text-muted">Miswanting</span>
                <span className="font-heading text-xl">{MISWANTING}</span>
              </span>
            </p>
          </Card>
          <Connection />
          <Kindness />
        </div>
      </div>
      <Strengths />
    </div>
  );
}
