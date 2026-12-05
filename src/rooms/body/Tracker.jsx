import { useMemo, useState } from 'react';
import { ComposedChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceArea, Legend } from 'recharts';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Choice from '../../components/ui/Choice.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { setDay } from '../../store/useDerived.js';
import { SWAP_IDEAS, SKIN_TRIGGERS, SYMPTOMS } from '../../data/seed/body.js';
import { weightSeries, cycleStats, phaseOn, phaseBands, PHASES, proteinStatus } from '../../store/selectors/body.js';
import { useMind, useLive, SectionTitle, IconButton } from '../mind/shared.jsx';
import { TOOLTIP, saveBody, NumberBox, Toggle, Meter } from './shared.jsx';

const find = (coll, date) => Object.values(coll || {}).find((r) => r.date === date && !r.deletedAt) || { date };

function DayLog({ date, setDate }) {
  const { collections, settings, today } = useMind();
  const b = find(collections.bodyLog, date);
  const day = find(collections.dayLog, date);
  const stats = useMemo(() => cycleStats(collections), [collections]);
  const phase = phaseOn(date, stats);
  const save = (patch) => saveBody(date, patch);
  const toggleIn = (key, v) => save({ [key]: (b[key] || []).includes(v) ? b[key].filter((x) => x !== v) : [...(b[key] || []), v] });
  const [swap, setSwap] = useState('');
  const unit = settings.units === 'imperial' ? 'lb' : 'kg';
  const protein = proteinStatus(b.protein, settings.proteinTarget);
  const pt = settings.proteinTarget || { min: 90, max: 110 };
  return (
    <>
      <Card>
        <SectionTitle
          icon="Activity"
          sub={phase ? `${phase} phase (estimated). ${PHASES.find((p) => p.key === phase).note}` : 'Strength, energy and care. Log what feels useful; skip the rest.'}
          action={
            <label className="flex items-center gap-2 text-sm font-semibold">
              <span className="sr-only">Day to log</span>
              <input type="date" className={`${inputClass} !w-auto`} value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
            </label>
          }
        >
          {date === today ? "Today's care log" : format(parseISO(date), 'EEEE d MMM')}
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <NumberBox id="weight" label="Morning weight" unit={unit} value={b.weight} onSave={(v) => save({ weight: v })} />
          <div className="flex flex-col gap-2">
            <NumberBox id="protein" label={`Protein (goal ${pt.min}–${pt.max} g)`} unit="g" value={b.protein} onSave={(v) => save({ protein: v })} />
            <Meter value={protein.pct} label="Protein toward today's goal" />
            <p className="text-xs text-muted">{protein.text}</p>
          </div>
          <NumberBox id="water" label="Water" unit="glasses" value={day.water} onSave={(v) => setDay(date, { water: v === '' ? null : v })} />
          <div className="flex flex-col gap-2">
            <NumberBox id="steps" label={`Steps (goal ${Number(settings.stepGoal || 7000).toLocaleString('en-US')}+)`} value={day.steps} className="!w-32" onSave={(v) => setDay(date, { steps: v === '' ? null : v })} />
            <Meter value={(Number(day.steps) || 0) / (settings.stepGoal || 7000)} label="Steps toward the goal" />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Meals today">
          <Toggle on={b.fibre} label="Fibre-rich meal" onChange={(v) => save({ fibre: v })} />
          <Toggle on={b.lowSugar} label="Low-sugar" onChange={(v) => save({ lowSugar: v })} />
          <Toggle on={b.oilMindful} label="Oil-mindful" onChange={(v) => save({ oilMindful: v })} />
        </div>
        <div className="mt-4">
          <p className="mb-1 text-sm font-semibold">Swaps I made</p>
          <div className="flex flex-wrap gap-1">
            {[...new Set([...SWAP_IDEAS, ...(b.swaps || [])])].map((s) => (
              <Toggle key={s} on={(b.swaps || []).includes(s)} label={s} onChange={() => toggleIn('swaps', s)} />
            ))}
          </div>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (swap.trim() && !(b.swaps || []).includes(swap.trim())) save({ swaps: [...(b.swaps || []), swap.trim()] });
              setSwap('');
            }}
          >
            <label htmlFor="own-swap" className="sr-only">
              Another swap
            </label>
            <input id="own-swap" className={`${inputClass} min-w-0 flex-1`} placeholder="Another swap, e.g. cola → lemon water" value={swap} onChange={(e) => setSwap(e.target.value)} />
            <Button type="submit" variant="soft">
              Add
            </Button>
          </form>
        </div>
      </Card>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle icon="Sparkles" sub="A score, a note, and anything that might have played a part.">
            Skin journal
          </SectionTitle>
          <Choice label="Skin today (1 rough, 5 clear)" options={[1, 2, 3, 4, 5]} value={b.skin ?? null} onChange={(v) => save({ skin: v ?? '' })} />
          <p className="mb-1 mt-3 text-sm font-semibold">Possible triggers</p>
          <div className="flex flex-wrap gap-1">
            {SKIN_TRIGGERS.map((t) => (
              <Toggle key={t} on={(b.triggers || []).includes(t)} label={t} onChange={() => toggleIn('triggers', t)} />
            ))}
          </div>
          {phase && <p className="mt-2 text-xs text-muted">Cycle phase is added for you: {phase}.</p>}
          <label className="mt-3 flex flex-col gap-1 text-sm font-semibold">
            Notes
            <textarea key={`skin-${date}`} rows={2} className={`${inputClass} font-normal`} defaultValue={b.skinNote || ''} onBlur={(e) => e.target.value !== (b.skinNote || '') && save({ skinNote: e.target.value })} />
          </label>
        </Card>
        <Card>
          <SectionTitle icon="Zap" sub="Energy and how your body feels. It all sits with your cycle phase, so patterns can show.">
            Symptoms & energy
          </SectionTitle>
          <Choice label="Energy" options={[1, 2, 3, 4, 5].map((n) => ({ value: n, name: `Energy ${n} of 5`, label: String(n) }))} value={day.energy ?? null} onChange={(v) => setDay(date, { energy: v })} />
          <Choice label="Mood" options={[1, 2, 3, 4, 5].map((n) => ({ value: n, name: `Mood ${n} of 5`, label: String(n) }))} value={day.mood ?? null} onChange={(v) => setDay(date, { mood: v })} />
          <p className="mb-1 mt-3 text-sm font-semibold">Noticing</p>
          <div className="flex flex-wrap gap-1">
            {SYMPTOMS.map((t) => (
              <Toggle key={t} on={(b.symptoms || []).includes(t)} label={t} onChange={() => toggleIn('symptoms', t)} />
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

function WeightChart() {
  const { collections, today, settings } = useMind();
  const [days, setDays] = useState(60);
  const series = useMemo(() => weightSeries(collections, today, days), [collections, today, days]);
  const stats = useMemo(() => cycleStats(collections), [collections]);
  const bands = useMemo(() => phaseBands(series.rows, stats), [series, stats]);
  const unit = settings.units === 'imperial' ? 'lb' : 'kg';
  const shown = new Set(bands.map((b) => b.phase));
  return (
    <Card>
      <SectionTitle icon="TrendingUp" sub="The 7-day average is the real story. Single weigh-ins move with water, salt, sleep and your cycle.">
        Weight trend
      </SectionTitle>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {series.latest != null ? (
          <p className="text-sm">
            7-day average <strong className="font-heading text-3xl">{series.latest}</strong> {unit}
            {series.change != null && <span className="text-muted"> · {series.change > 0 ? '+' : ''}{series.change} over a week</span>}
          </p>
        ) : (
          <p className="text-sm text-muted">Nothing here yet. A morning weigh-in now and then is plenty.</p>
        )}
        <div className="ml-auto flex gap-1" role="group" aria-label="Range">
          {[30, 60, 180].map((d) => (
            <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={`min-h-11 rounded-full px-3 text-sm ${days === d ? 'bg-accent text-accent-ink' : 'bg-surface-2'}`}>
              {d} days
            </button>
          ))}
        </div>
      </div>
      {series.count > 0 && (
        <div className="h-64 w-full">
          <ResponsiveContainer>
            <ComposedChart data={series.rows} margin={{ left: -16, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              {bands.map((b) => {
                const p = PHASES.find((x) => x.key === b.phase);
                return <ReferenceArea key={`${b.phase}-${b.start}`} x1={b.x1} x2={b.x2} fill={p.fill} fillOpacity={p.opacity} strokeOpacity={0} ifOverflow="hidden" />;
              })}
              <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} tickLine={false} minTickGap={24} />
              <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} domain={['dataMin - 1', 'dataMax + 1']} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text)' }} />
              <Line type="monotone" dataKey="weight" name="Weigh-in" stroke="var(--muted)" strokeOpacity={0} dot={{ r: 3, fill: 'var(--muted)', fillOpacity: 0.45, strokeOpacity: 0 }} activeDot={{ r: 4 }} isAnimationActive={false} connectNulls={false} />
              <Line type="monotone" dataKey="avg" name="7-day average" stroke="var(--accent)" strokeWidth={3} dot={false} connectNulls />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
      {shown.size > 0 && (
        <ul className="mt-2 flex flex-wrap gap-3 text-xs" aria-label="Cycle phase bands">
          {PHASES.filter((p) => shown.has(p.key)).map((p) => (
            <li key={p.key} className="flex items-center gap-1">
              <span className="inline-block h-3 w-5 rounded" style={{ background: p.fill, opacity: Math.min(1, p.opacity * 3) }} aria-hidden="true" />
              {p.key}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Measurements() {
  const { collections, settings, today } = useMind();
  const list = useLive(collections, 'measurement', (a, b) => String(b.date).localeCompare(String(a.date)));
  const [draft, setDraft] = useState({ waist: '', hip: '' });
  const save = (patch) => useStore.getState().setSingleton('settings', patch);
  const unit = settings.units === 'imperial' ? 'in' : 'cm';
  if (!settings.showMeasurements) {
    return (
      <div>
        <Button variant="quiet" onClick={() => save({ showMeasurements: true })}>
          <Icon name="Ruler" size={16} /> Show measurements (optional, monthly)
        </Button>
      </div>
    );
  }
  return (
    <Card>
      <SectionTitle icon="Ruler" sub="Once a month at most, only if it helps." action={<Button variant="quiet" onClick={() => save({ showMeasurements: false })}>Hide</Button>}>
        Measurements
      </SectionTitle>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.waist && !draft.hip) return;
          useStore.getState().add('measurement', { date: today, waist: draft.waist === '' ? '' : Number(draft.waist), hip: draft.hip === '' ? '' : Number(draft.hip) });
          setDraft({ waist: '', hip: '' });
        }}
      >
        {['waist', 'hip'].map((k) => (
          <label key={k} className="flex flex-col gap-1 text-sm font-semibold capitalize">
            {k} ({unit})
            <input inputMode="decimal" className={`${inputClass} !w-28`} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value.replace(/[^\d.]/g, '') })} />
          </label>
        ))}
        <Button type="submit" variant="soft">
          Save
        </Button>
      </form>
      {list.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 text-sm">
          {list.slice(0, 6).map((m) => (
            <li key={m.id} className="flex items-center gap-2">
              <span className="w-24 text-muted">{format(parseISO(m.date), 'd MMM yyyy')}</span>
              <span className="flex-1">
                Waist {m.waist || '—'} · Hip {m.hip || '—'} {unit}
              </span>
              <IconButton icon="X" label={`Remove measurement from ${m.date}`} onClick={() => useStore.getState().remove('measurement', m.id, { label: 'Measurement removed' })} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function Tracker() {
  const { today } = useMind();
  const [date, setDate] = useState(today);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <DayLog date={date} setDate={setDate} />
      <WeightChart />
      <Measurements />
    </div>
  );
}
