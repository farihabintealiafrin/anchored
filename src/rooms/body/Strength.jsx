import { useEffect, useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { useStore } from '../../store/index.js';
import { FLOOR_ROUTINE } from '../../data/seed/body.js';
import { workoutsSorted, exerciseProgress } from '../../store/selectors/body.js';
import { useMind, useLive, SectionTitle, IconButton, EditSheet } from '../mind/shared.jsx';
import { TOOLTIP } from './shared.jsx';
import Swim from './Swim.jsx';

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

function useTick(on) {
  const [, setN] = useState(0);
  useEffect(() => {
    if (!on) return undefined;
    const t = setInterval(() => setN((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [on]);
}

function RestTimer() {
  const [until, setUntil] = useState(null);
  useTick(!!until);
  const left = until ? Math.round((until - Date.now()) / 1000) : 0;
  useEffect(() => {
    if (until && left <= 0) {
      setUntil(null);
      toast({ message: 'Rest done. Next set when you are ready.' });
    }
  }, [until, left]);
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="font-semibold">Rest</span>
      {until ? (
        <>
          <span className="font-heading text-2xl tabular-nums" aria-live="polite">
            {clock(left)}
          </span>
          <Button variant="ghost" className="px-3" onClick={() => setUntil(null)}>
            Skip
          </Button>
        </>
      ) : (
        [60, 90, 120].map((s) => (
          <Button key={s} variant="soft" className="px-3" onClick={() => setUntil(Date.now() + s * 1000)}>
            {s} s
          </Button>
        ))
      )}
    </div>
  );
}

function SetAdder({ onAdd, label }) {
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!reps) return;
        onAdd({ reps: Number(reps), weight: weight === '' ? 0 : Number(weight) });
      }}
    >
      <label className="flex flex-col text-xs font-semibold">
        Reps
        <input inputMode="numeric" aria-label={`Reps for ${label}`} className={`${inputClass} !w-20`} value={reps} onChange={(e) => setReps(e.target.value.replace(/\D/g, ''))} />
      </label>
      <label className="flex flex-col text-xs font-semibold">
        Weight (kg)
        <input inputMode="decimal" aria-label={`Weight for ${label}`} className={`${inputClass} !w-24`} value={weight} onChange={(e) => setWeight(e.target.value.replace(/[^\d.]/g, ''))} />
      </label>
      <Button type="submit" variant="soft" className="px-4">
        Log set
      </Button>
    </form>
  );
}

function Session({ w, exercises }) {
  useTick(true);
  const s = useStore.getState;
  const started = w.startedAt ? new Date(w.startedAt).getTime() : Date.now();
  const elapsed = Math.round((Date.now() - started) / 1000);
  const plan = w.items || [];
  const addSet = (exerciseId, set) => s().update('workout', w.id, { sets: [...(w.sets || []), { ...set, exerciseId }] });
  return (
    <Card>
      <SectionTitle icon="Timer" sub={w.name}>
        Session · <span className="tabular-nums">{clock(elapsed)}</span>
      </SectionTitle>
      <RestTimer />
      <ul className="mt-4 flex flex-col gap-3">
        {plan.map((item) => {
          const ex = exercises[item.exerciseId];
          const sets = (w.sets || []).filter((x) => x.exerciseId === item.exerciseId);
          return (
            <li key={item.exerciseId} className="rounded-2xl bg-surface-2 p-3">
              <p className="font-semibold">
                {ex?.name || 'Exercise'} <span className="font-normal text-muted">· {item.sets} × {item.reps}</span>
              </p>
              {ex?.cue && <p className="text-xs text-muted">{ex.cue}</p>}
              {sets.length > 0 && (
                <p className="my-2 flex flex-wrap gap-1 text-xs">
                  {sets.map((x, i) => (
                    <span key={i} className="rounded-full bg-surface px-2.5 py-1">
                      {x.reps} × {x.weight || 0} kg
                    </span>
                  ))}
                </p>
              )}
              <SetAdder label={ex?.name || 'exercise'} onAdd={(set) => addSet(item.exerciseId, set)} />
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          onClick={() => {
            s().update('workout', w.id, { done: true, minutes: Math.max(1, Math.round(elapsed / 60)) });
            toast({ message: 'Workout saved. Strong and kind to your knees.' });
          }}
        >
          <Icon name="Check" size={16} /> Finish
        </Button>
        <Button variant="quiet" onClick={() => s().remove('workout', w.id, { label: 'Session discarded' })}>
          Discard
        </Button>
      </div>
    </Card>
  );
}

function Floor() {
  const { today } = useMind();
  return (
    <Card>
      <SectionTitle icon="Flower2" sub="For period and low-energy days. Ten gentle minutes count as done.">
        The 10-minute floor
      </SectionTitle>
      <ol className="mb-3 flex flex-col gap-1 text-sm">
        {FLOOR_ROUTINE.map((r, i) => (
          <li key={r.name} className="flex gap-2">
            <span className="w-5 text-muted">{i + 1}.</span>
            <span className="flex-1">{r.name}</span>
            <span className="text-muted">{r.minutes} min</span>
          </li>
        ))}
      </ol>
      <Button
        variant="soft"
        onClick={() => {
          useStore.getState().add('workout', { date: today, name: 'Mobility & hip stretch floor', floor: true, done: true, minutes: 10, sets: [] });
          toast({ message: 'Floor done. That counts, fully.' });
        }}
      >
        <Icon name="Check" size={16} /> I did the floor
      </Button>
    </Card>
  );
}

const exFields = [
  { key: 'name', label: 'Exercise' },
  { key: 'focus', label: 'Focus' },
  { key: 'cue', label: 'Form cue', type: 'textarea', rows: 2 },
  { key: 'kneeFriendly', label: 'Knee-friendly', type: 'checkbox' },
];

function Progress({ exercises }) {
  const { collections } = useMind();
  const [id, setId] = useState(exercises[0]?.id || '');
  const rows = useMemo(() => (id ? exerciseProgress(collections, id) : []), [collections, id]);
  return (
    <Card>
      <SectionTitle icon="TrendingUp" sub="Small, steady increases. Heaviest set and total volume each session.">
        Progressive overload
      </SectionTitle>
      <label className="mb-3 flex flex-col gap-1 text-sm font-semibold">
        Exercise
        <select className={inputClass} value={id} onChange={(e) => setId(e.target.value)}>
          {exercises.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
      </label>
      {rows.length ? (
        <div className="h-56 w-full">
          <ResponsiveContainer>
            <LineChart data={rows} margin={{ left: -16, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} tickLine={false} />
              <YAxis yAxisId="w" stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis yAxisId="v" orientation="right" hide />
              <Tooltip contentStyle={TOOLTIP} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text)' }} />
              <Line yAxisId="w" type="monotone" dataKey="best" name="Heaviest set (kg)" stroke="var(--accent)" strokeWidth={2} dot={{ r: 4 }} />
              <Line yAxisId="v" type="monotone" dataKey="volume" name="Volume" stroke="var(--muted)" strokeDasharray="5 4" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="text-sm text-muted">Log a few sets of this one and the line will start to climb.</p>
      )}
    </Card>
  );
}

export default function Strength() {
  const { collections, today } = useMind();
  const templates = useLive(collections, 'workoutTemplate');
  const exerciseList = useLive(collections, 'exerciseTemplate');
  const exercises = collections.exerciseTemplate || {};
  const workouts = useMemo(() => workoutsSorted(collections), [collections]);
  const active = workouts.find((w) => w.done === false);
  const mode = Object.values(collections.dayLog || {}).find((d) => d.date === today && !d.deletedAt)?.mode;
  const [editing, setEditing] = useState(null);
  const start = (t) =>
    useStore.getState().add('workout', { date: today, templateId: t.id, name: t.name, items: t.items, sets: [], done: false, floor: false, startedAt: new Date().toISOString() });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {active ? (
        <Session w={active} exercises={exercises} />
      ) : (
        <Card>
          <SectionTitle icon="Dumbbell" sub="Knee-friendly splits for gym days. Pick one and start the timer.">
            Gym
          </SectionTitle>
          <ul className="grid gap-3 md:grid-cols-3">
            {templates.map((t) => (
              <li key={t.id} className={`flex flex-col gap-2 rounded-2xl p-4 ${t.mode === mode ? 'bg-accent/15 ring-1 ring-[var(--accent)]' : 'bg-surface-2'}`}>
                <p className="font-heading text-xl">{t.name}</p>
                {t.mode === mode && <p className="text-xs font-semibold">Matches today's mode</p>}
                <ul className="text-sm text-muted">
                  {(t.items || []).map((i) => (
                    <li key={i.exerciseId}>
                      {exercises[i.exerciseId]?.name || 'Exercise'} · {i.sets} × {i.reps}
                    </li>
                  ))}
                </ul>
                <Button className="mt-auto self-start" onClick={() => start(t)}>
                  <Icon name="Play" size={16} /> Start
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Swim />
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <Floor />
        <Progress exercises={exerciseList} />
      </div>
      <Card>
        <SectionTitle
          icon="ListChecks"
          sub="Each one is tagged knee-friendly, with a cue to keep the form kind."
          action={
            <Button variant="soft" onClick={() => setEditing({ new: true, name: '', focus: '', cue: '', kneeFriendly: true, order: Date.now() })}>
              <Icon name="Plus" size={16} /> Add
            </Button>
          }
        >
          Exercise library
        </SectionTitle>
        <ul className="grid gap-2 md:grid-cols-2">
          {exerciseList.map((e) => (
            <li key={e.id} className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {e.name} {e.kneeFriendly && <span className="ml-1 rounded-full bg-surface px-2 py-0.5 text-xs font-normal">knee-friendly</span>}
                </p>
                <p className="text-xs text-muted">{[e.focus, e.cue].filter(Boolean).join(' · ')}</p>
              </div>
              <IconButton icon="Pencil" label={`Edit ${e.name}`} onClick={() => setEditing(e)} />
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <SectionTitle icon="CalendarDays" sub="Every session, floors included.">
          Recent workouts
        </SectionTitle>
        {workouts.filter((w) => w.done !== false).length ? (
          <ul className="flex flex-col gap-1 text-sm">
            {workouts
              .filter((w) => w.done !== false)
              .slice(0, 10)
              .map((w) => (
                <li key={w.id} className="flex flex-wrap gap-2">
                  <span className="w-24 text-muted">{w.date ? format(parseISO(w.date), 'EEE d MMM') : ''}</span>
                  <span className="flex-1">{w.name || 'Workout'}</span>
                  <span className="text-muted">
                    {w.floor ? 'floor' : `${(w.sets || []).length} sets`}
                    {w.minutes ? ` · ${w.minutes} min` : ''}
                  </span>
                </li>
              ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Nothing here yet. The floor counts too, whenever you're ready.</p>
        )}
        <p className="mt-2 text-xs text-muted">Workouts tick a habit linked to workouts on Goals & Habits automatically.</p>
      </Card>
      <EditSheet collection="exerciseTemplate" editing={editing} onClose={() => setEditing(null)} fields={exFields} title={editing?.new ? 'Add an exercise' : 'Edit exercise'} removeLabel="Exercise removed" />
    </div>
  );
}
