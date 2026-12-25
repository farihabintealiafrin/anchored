import { useState } from 'react';
import Modal from '../../components/ui/Modal.jsx';
import Button from '../../components/ui/Button.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { useStore } from '../../store/index.js';
import { useList } from '../../store/hooks.js';
import { WEEKDAYS_SHORT } from '../../lib/days.js';
import { dayKey } from '../../lib/dates.js';

const LAWS = [
  { key: 'obvious', label: 'Make it obvious', hint: 'The cue: when and where?' },
  { key: 'attractive', label: 'Make it attractive', hint: 'A bundle: pair it with something you enjoy.' },
  { key: 'easy', label: 'Make it easy', hint: 'The floor version is ready.' },
  { key: 'satisfying', label: 'Make it satisfying', hint: 'A small reward right after.' },
];

const AUTO = [
  { id: '', label: 'Only when I tick it' },
  { id: 'quranLog', label: 'Quran log' },
  { id: 'prayerLog', label: 'Prayer check-ins' },
  { id: 'workout', label: 'Workouts' },
  { id: 'steps', label: 'Steps in the check-in' },
  { id: 'water', label: 'Water in the check-in' },
];

export default function HabitEditor({ habit, onClose }) {
  const goals = useList('goal');
  const identities = useList('identityStatement');
  const [v, setV] = useState({
    name: '',
    icon: '🌱',
    color: '#6b8f71',
    floorVersion: '',
    stack: { after: '', will: '' },
    frequency: { type: 'daily' },
    goalId: '',
    identityId: '',
    autoSource: '',
    target: '',
    floorTarget: '',
    unit: '',
    excusedInPeriod: false,
    fourLaws: {},
    ...habit,
  });
  const set = (patch) => setV({ ...v, ...patch });
  const f = v.frequency || { type: 'daily' };

  function save(e) {
    e.preventDefault();
    const s = useStore.getState();
    const fields = {
      name: v.name.trim(),
      icon: v.icon,
      color: v.color,
      floorVersion: v.floorVersion,
      stack: v.stack,
      frequency: v.frequency,
      goalId: v.goalId || null,
      identityId: v.identityId || null,
      autoSource: v.autoSource || null,
      target: v.target === '' ? null : Number(v.target),
      floorTarget: v.floorTarget === '' ? null : Number(v.floorTarget),
      unit: v.unit,
      excusedInPeriod: !!v.excusedInPeriod,
      fourLaws: v.fourLaws,
    };
    if (v.id) s.update('habit', v.id, fields);
    else s.add('habit', { ...fields, order: 999, archived: false, startDate: dayKey() });
    if (fields.identityId) {
      const ident = s.collections.identityStatement[fields.identityId];
      const id = v.id;
      if (id && ident && !(ident.habitIds || []).includes(id)) s.update('identityStatement', ident.id, { habitIds: [...(ident.habitIds || []), id] });
    }
    onClose();
  }

  return (
    <Modal open onClose={onClose} title={v.id ? 'Edit habit' : 'New habit'} wide>
      <form className="flex flex-col gap-4" onSubmit={save}>
        <div className="grid grid-cols-[1fr_5rem_5rem] gap-3">
          <Field label="Habit">{(id) => <input id={id} required className={inputClass} value={v.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
          <Field label="Icon">{(id) => <input id={id} className={inputClass} value={v.icon} onChange={(e) => set({ icon: e.target.value })} maxLength={4} />}</Field>
          <Field label="Colour">{(id) => <input id={id} type="color" className="h-11 w-full rounded-xl" value={v.color} onChange={(e) => set({ color: e.target.value })} />}</Field>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-semibold">How often</legend>
          <div className="flex flex-wrap gap-3">
            {[
              ['daily', 'Every day'],
              ['perWeek', 'Some times a week'],
              ['days', 'On set days'],
            ].map(([t, label]) => (
              <label key={t} className="flex min-h-11 items-center gap-2">
                <input type="radio" checked={f.type === t} onChange={() => set({ frequency: { type: t, times: f.times || 3, days: f.days || [1, 3, 5] } })} />
                {label}
              </label>
            ))}
          </div>
          {f.type === 'perWeek' && (
            <label className="flex items-center gap-2">
              <input type="number" min="1" max="7" className={`${inputClass} w-20`} value={f.times} onChange={(e) => set({ frequency: { ...f, times: Number(e.target.value) || 1 } })} />
              times a week
            </label>
          )}
          {f.type === 'days' && (
            <div className="flex flex-wrap gap-1">
              {WEEKDAYS_SHORT.map((d, i) => (
                <label key={d} className={`flex min-h-11 items-center rounded-full px-3 ${f.days?.includes(i) ? 'bg-accent text-accent-ink' : 'bg-surface-2'}`}>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={!!f.days?.includes(i)}
                    onChange={(e) => set({ frequency: { ...f, days: e.target.checked ? [...(f.days || []), i] : f.days.filter((x) => x !== i) } })}
                  />
                  {d}
                </label>
              ))}
            </div>
          )}
        </fieldset>
        <Field label="2-minute floor version" hint="The tiniest version that still counts, for low-energy days.">
          {(id) => <input id={id} className={inputClass} value={v.floorVersion} onChange={(e) => set({ floorVersion: e.target.value })} placeholder="Read one page" />}
        </Field>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Habit stack: After…">{(id) => <input id={id} className={inputClass} value={v.stack?.after || ''} onChange={(e) => set({ stack: { ...v.stack, after: e.target.value } })} placeholder="Fajr" />}</Field>
          <Field label="…I will">{(id) => <input id={id} className={inputClass} value={v.stack?.will || ''} onChange={(e) => set({ stack: { ...v.stack, will: e.target.value } })} placeholder="read 3 ayahs" />}</Field>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Linked goal">
            {(id) => (
              <select id={id} className={inputClass} value={v.goalId || ''} onChange={(e) => set({ goalId: e.target.value })}>
                <option value="">None</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Identity">
            {(id) => (
              <select id={id} className={inputClass} value={v.identityId || ''} onChange={(e) => set({ identityId: e.target.value })}>
                <option value="">None</option>
                {identities.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.text}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Tick it automatically from another log</summary>
          <div className="mt-2 grid gap-3 md:grid-cols-4">
            <Field label="Source">
              {(id) => (
                <select id={id} className={inputClass} value={v.autoSource || ''} onChange={(e) => set({ autoSource: e.target.value })}>
                  {AUTO.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            {['steps', 'water'].includes(v.autoSource) && (
              <>
                <Field label="Full at">{(id) => <input id={id} type="number" className={inputClass} value={v.target ?? ''} onChange={(e) => set({ target: e.target.value })} />}</Field>
                <Field label="Floor at">{(id) => <input id={id} type="number" className={inputClass} value={v.floorTarget ?? ''} onChange={(e) => set({ floorTarget: e.target.value })} />}</Field>
              </>
            )}
          </div>
          <label className="mt-2 flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={!!v.excusedInPeriod} onChange={(e) => set({ excusedInPeriod: e.target.checked })} />
            Rest this habit on Period days (no streak effect)
          </label>
        </details>
        <fieldset>
          <legend className="text-sm font-semibold">The four laws</legend>
          <div className="mt-1 grid gap-2 md:grid-cols-2">
            {LAWS.map((l) => (
              <label key={l.key} className="flex items-start gap-2 rounded-xl bg-surface-2 p-2">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={!!v.fourLaws?.[l.key]}
                  onChange={(e) => set({ fourLaws: { ...v.fourLaws, [l.key]: e.target.checked } })}
                />
                <span>
                  {l.label}
                  <span className="block text-xs text-muted">{l.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Save habit</Button>
          {v.id && (
            <Button
              variant="ghost"
              onClick={() => {
                useStore.getState().update('habit', v.id, { archived: !v.archived });
                onClose();
              }}
            >
              {v.archived ? 'Bring back' : 'Rest this habit (archive)'}
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}
