import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useList } from '../../store/hooks.js';
import { useStore } from '../../store/index.js';
import { toast } from '../../components/ui/toastStore.js';
import { dhikrHistory, dhikrToday, dhikrStepIndex } from '../../store/selectors/faith.js';
import { useFaith, SectionTitle, Arabic, Verify, chipClass } from './shared.jsx';

/** A soft buzz on phones that support it. Never on desktops, never if she reduced effects. */
export function gentleBuzz(settings) {
  if (settings?.reduceEffects) return;
  try {
    navigator.vibrate?.([35, 70, 35]);
  } catch {
    /* not supported */
  }
}

function defaultPreset(presets, hour) {
  const want = hour < 12 ? 'morning' : hour >= 15 && hour < 21 ? 'evening' : 'afterPrayer';
  return presets.find((p) => p.seedKey === want) || presets[0];
}

function saveCount(today, preset, counts) {
  const total = counts.reduce((n, c) => n + (c || 0), 0);
  useStore.getState().upsertKeyed('dhikrCount', `${today}:${preset.id}`, { date: today, presetId: preset.id, name: preset.name, counts, total });
}

function Counter({ preset, today, settings, initial }) {
  const [counts, setCounts] = useState(initial);
  const [said, setSaid] = useState('');
  const pending = useRef(null);
  const latest = useRef(counts);
  latest.current = counts;

  // Saves a moment after the last tap (not on every tap), and always when she leaves.
  useEffect(
    () => () => {
      if (pending.current) {
        clearTimeout(pending.current);
        saveCount(today, preset, latest.current);
      }
    },
    [today, preset]
  );
  const queueSave = (next) => {
    clearTimeout(pending.current);
    pending.current = setTimeout(() => {
      pending.current = null;
      saveCount(today, preset, next);
    }, 600);
  };

  const steps = preset.steps || [];
  const i = dhikrStepIndex(preset, counts);
  const step = steps[i] || {};
  const target = Number(step.target) || 0;
  const n = counts[i] || 0;
  const allDone = steps.length > 0 && steps.every((s, k) => Number(s.target) && (counts[k] || 0) >= Number(s.target));

  function tap() {
    if (allDone) return;
    const next = [...counts];
    next[i] = (next[i] || 0) + 1;
    setCounts(next);
    queueSave(next);
    if (target && next[i] === target) {
      gentleBuzz(settings);
      const after = steps[i + 1];
      setSaid(after ? `${step.transliteration}: ${target}. Next, ${after.transliteration}.` : `${preset.name} complete. May Allah accept it.`);
    }
  }
  function undoOne() {
    const next = [...counts];
    let k = next[i] ? i : i - 1;
    while (k >= 0 && !next[k]) k--;
    if (k < 0) return;
    next[k] -= 1;
    setCounts(next);
    queueSave(next);
  }
  function reset() {
    const before = counts;
    setCounts([]);
    setSaid('');
    clearTimeout(pending.current);
    pending.current = null;
    saveCount(today, preset, []);
    toast({ message: 'Counter reset.', action: { label: 'Undo', run: () => (setCounts(before), saveCount(today, preset, before)) } });
  }

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div className="min-h-24">
        <Arabic className="text-3xl">{step.arabic}</Arabic>
        <p className="italic">{step.transliteration}</p>
        {step.meaning && <p className="text-sm text-muted">{step.meaning}</p>}
      </div>
      <button
        type="button"
        onClick={tap}
        aria-label={allDone ? `${preset.name} complete` : `Count. ${n}${target ? ` of ${target}` : ''}`}
        className="flex h-56 w-56 select-none flex-col items-center justify-center rounded-full bg-accent text-accent-ink shadow-md transition duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring motion-reduce:transition-none sm:h-64 sm:w-64"
        style={{ touchAction: 'manipulation' }}
      >
        {allDone ? (
          <>
            <Icon name="Check" size={40} />
            <span className="mt-2 font-heading text-2xl">Complete</span>
          </>
        ) : (
          <>
            <span className="font-heading text-6xl tabular-nums">{n}</span>
            <span className="mt-1 text-sm opacity-90">{target ? `of ${target}` : 'tap to count'}</span>
          </>
        )}
      </button>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
      {said && (
        <p className="text-sm" aria-hidden="true">
          {said}
        </p>
      )}
      {steps.length > 1 && (
        <ol className="flex flex-wrap justify-center gap-2 text-sm" aria-label="Steps">
          {steps.map((s, k) => {
            const t = Number(s.target) || 0;
            const c = counts[k] || 0;
            const done = t && c >= t;
            return (
              <li key={s.key || k} className={`flex items-center gap-1 rounded-full px-3 py-1.5 ${k === i && !allDone ? 'bg-accent text-accent-ink' : 'bg-surface-2'}`}>
                {done ? <Icon name="Check" size={14} /> : null}
                {s.transliteration.split(' ').slice(0, 3).join(' ')} · {c}/{t || '∞'}
              </li>
            );
          })}
        </ol>
      )}
      <Verify source={step.source} />
      <div className="flex gap-2">
        <Button variant="soft" onClick={undoOne}>
          <Icon name="Undo2" size={16} /> One back
        </Button>
        <Button variant="ghost" onClick={reset}>
          <Icon name="RotateCcw" size={16} /> Reset
        </Button>
      </div>
    </div>
  );
}

function PresetEditor({ preset, onDone }) {
  const [steps, setSteps] = useState(preset.steps.map((s) => ({ ...s })));
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        useStore.getState().update('dhikrPreset', preset.id, { steps: steps.map((s) => ({ ...s, target: Math.max(0, Number(s.target) || 0) })) });
        onDone();
      }}
    >
      {steps.map((s, k) => (
        <Field key={s.key || k} label={`${s.transliteration} — target`} hint="0 means no target, just count.">
          {(id) => <input id={id} type="number" min={0} inputMode="numeric" className={`${inputClass} max-w-32`} value={s.target} onChange={(e) => setSteps((all) => all.map((x, j) => (j === k ? { ...x, target: e.target.value } : x)))} />}
        </Field>
      ))}
      <div className="flex gap-2">
        <Button type="submit">Save targets</Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function NewPreset({ onDone }) {
  const [d, setD] = useState({ name: '', transliteration: '', arabic: '', target: 33 });
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }));
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.transliteration.trim() && !d.name.trim()) return;
        const words = d.transliteration.trim() || d.name.trim();
        const rec = useStore.getState().add('dhikrPreset', {
          name: d.name.trim() || words,
          period: 'anytime',
          order: Date.now(),
          steps: [{ key: 'mine', arabic: d.arabic.trim(), transliteration: words, meaning: '', target: Math.max(0, Number(d.target) || 0), source: '' }],
        });
        onDone(rec.id);
      }}
    >
      <Field label="Name">{(id) => <input id={id} className={inputClass} value={d.name} onChange={(e) => set('name', e.target.value)} />}</Field>
      <Field label="The words">{(id) => <input id={id} className={inputClass} value={d.transliteration} onChange={(e) => set('transliteration', e.target.value)} />}</Field>
      <Field label="Arabic (optional)">{(id) => <input id={id} lang="ar" dir="rtl" className={`${inputClass} font-arabic text-xl`} value={d.arabic} onChange={(e) => set('arabic', e.target.value)} />}</Field>
      <Field label="Target" hint="0 for no target.">{(id) => <input id={id} type="number" min={0} className={inputClass} value={d.target} onChange={(e) => set('target', e.target.value)} />}</Field>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit">Add</Button>
        <Button variant="ghost" onClick={() => onDone(null)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export default function Dhikr() {
  const { collections, today, now, settings } = useFaith();
  const presets = useList('dhikrPreset', 'order');
  const [params, setParams] = useSearchParams();
  const [chosen, setChosen] = useState(null);
  const [mode, setMode] = useState(null); // 'edit' | 'new'
  const wanted = params.get('preset');
  const preset = presets.find((p) => p.id === chosen) || presets.find((p) => p.seedKey === wanted) || defaultPreset(presets, now.getHours());
  const todays = useMemo(() => dhikrToday(collections, today), [collections, today]);
  const history = useMemo(() => dhikrHistory(collections, today), [collections, today]);
  const peak = Math.max(1, ...history.map((h) => h.total));
  const saved = todays.find((c) => c.presetId === preset?.id);

  function choose(id) {
    setChosen(id);
    setMode(null);
    if (wanted) setParams({}, { replace: true });
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <SectionTitle icon="Sparkles" sub="Tap the circle to count. Your phone gives a soft buzz at each target.">
          Dhikr counter
        </SectionTitle>
        <div className="-mx-1 mb-4 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Preset">
          {presets.map((p) => (
            <button key={p.id} type="button" aria-pressed={p.id === preset?.id} onClick={() => choose(p.id)} className={chipClass(p.id === preset?.id)}>
              {p.name}
            </button>
          ))}
          <button type="button" onClick={() => setMode('new')} className={`${chipClass(false)} flex items-center gap-1`}>
            <Icon name="Plus" size={14} /> Your own
          </button>
        </div>
        {mode === 'new' ? (
          <NewPreset onDone={(id) => (id ? choose(id) : setMode(null))} />
        ) : preset ? (
          mode === 'edit' ? (
            <PresetEditor preset={preset} onDone={() => setMode(null)} />
          ) : (
            <>
              <Counter key={`${preset.id}:${today}:${preset.updatedAt}`} preset={preset} today={today} settings={settings} initial={saved?.counts || []} />
              <div className="mt-4 flex justify-center gap-2">
                <Button variant="quiet" onClick={() => setMode('edit')}>
                  Change targets
                </Button>
                {!preset.seeded && (
                  <Button variant="quiet" onClick={() => (useStore.getState().remove('dhikrPreset', preset.id, { label: 'Preset removed' }), setChosen(null))}>
                    Remove this preset
                  </Button>
                )}
              </div>
            </>
          )
        ) : (
          <p className="text-sm text-muted">No presets yet. Want to add your own?</p>
        )}
      </Card>
      <Card>
        <SectionTitle icon="CalendarDays" sub={todays.length ? `Today: ${todays.map((c) => `${c.name} ${c.total}`).join(' · ')}` : 'Nothing counted yet today. Even one SubhanAllah is remembered.'}>
          The last seven days
        </SectionTitle>
        <ul className="flex h-32 items-end gap-2" aria-label="Dhikr counted each day">
          {history.map((h) => (
            <li key={h.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1" aria-label={`${h.label}: ${h.total}`} title={`${h.total}`}>
              <span className="text-xs tabular-nums text-muted">{h.total || ''}</span>
              <span className="w-full max-w-10 rounded-t bg-accent" style={{ height: `${(h.total / peak) * 70}%`, minHeight: h.total ? 4 : 0 }} />
              <span className="text-xs text-muted">{h.label}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
