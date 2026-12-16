import { useMemo, useState } from 'react';
import { FoldHeading } from '../../components/ui/Fold.jsx';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Choice from '../../components/ui/Choice.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { useStore } from '../../store/index.js';
import { useList } from '../../store/hooks.js';
import { useCollections } from '../../store/useDerived.js';
import { bundleUsage } from '../../store/selectors/today.js';
import { BUNDLE_EXAMPLES } from '../../data/seed/goals.js';
import { useFocus } from '../../components/shell/focusStore.js';
import { Icon } from '../../components/ui/RoomIcon.jsx';

/** Pair a should-do with a want-to-do; the reward unlocks when the timer ends. */
export default function TemptationBundle() {
  const pairs = useList('bundlePair');
  // Debates waiting on the Ideas shelf make good rewards, and active courses good should-dos.
  const debates = useList('debate').filter((d) => d.status === 'To watch' && (d.title || d.motion));
  const courses = useList('course').filter((c) => c.status === 'active' && c.title);
  const collections = useCollections();
  const usage = useMemo(() => bundleUsage(collections), [collections]);
  const running = useFocus((s) => s.running);
  const [shouldDo, setShouldDo] = useState('');
  const [wantTo, setWantTo] = useState('');
  const [minutes, setMinutes] = useState(25);
  const [pairId, setPairId] = useState(null);

  function pick(p) {
    setShouldDo(p.shouldDo);
    setWantTo(p.wantTo);
    setMinutes(p.minutes || 25);
    setPairId(p.id);
  }

  function savePair() {
    const p = useStore.getState().add('bundlePair', { shouldDo: shouldDo.trim(), wantTo: wantTo.trim(), minutes, favourite: true });
    setPairId(p.id);
  }

  function start() {
    useFocus.getState().start({ minutes, bundle: { pairId, shouldDo: shouldDo.trim(), wantTo: wantTo.trim() }, link: { kind: 'other', label: shouldDo.trim() } });
  }

  return (
    <Card>
      <FoldHeading wrapClass="">Temptation bundling</FoldHeading>
      <p className="mb-3 text-sm text-muted">Do the thing, then the treat. The reward unlocks when the timer ends.</p>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Should-do">
          {(id) => (
            <>
              <input id={id} list="should-do" className={inputClass} value={shouldDo} onChange={(e) => (setShouldDo(e.target.value), setPairId(null))} placeholder="A Coursera module" />
              <datalist id="should-do">
                {[...courses.map((c) => `${c.title}: next 15 minutes`), ...BUNDLE_EXAMPLES.shouldDo].map((x) => (
                  <option key={x} value={x} />
                ))}
              </datalist>
            </>
          )}
        </Field>
        <Field label="Want-to-do (the reward)">
          {(id) => (
            <>
              <input id={id} list="want-to" className={inputClass} value={wantTo} onChange={(e) => (setWantTo(e.target.value), setPairId(null))} placeholder="An Oxford Union video" />
              <datalist id="want-to">
                {[...debates.map((d) => `Watch: ${d.title || d.motion}`), ...BUNDLE_EXAMPLES.wantTo].map((x) => (
                  <option key={x} value={x} />
                ))}
              </datalist>
            </>
          )}
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <Choice label="Minutes" options={[25, 50]} value={minutes} onChange={(v) => setMinutes(v || 25)} size="sm" />
        <Field label="Or">{(id) => <input id={id} type="number" min="5" max="180" className={`${inputClass} w-24`} value={minutes} onChange={(e) => setMinutes(Number(e.target.value) || 25)} />}</Field>
        <Button onClick={start} disabled={!shouldDo.trim() || !wantTo.trim() || !!running}>
          {running ? 'A timer is running' : 'Start'}
        </Button>
        <Button variant="soft" onClick={savePair} disabled={!shouldDo.trim() || !wantTo.trim() || !!pairId}>
          <Icon name="Heart" size={16} /> Save pair
        </Button>
      </div>
      {pairs.length > 0 && (
        <div className="mt-4">
          <p className="mb-1 text-sm font-semibold">Favourite pairs</p>
          <ul className="flex flex-col gap-1">
            {pairs.map((p) => (
              <li key={p.id} className="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-1 text-sm">
                <button className="min-h-11 flex-1 text-left" onClick={() => pick(p)}>
                  {p.shouldDo} <Icon name="ChevronRight" size={14} className="mx-1 text-muted" /> <span className="text-accent">{p.wantTo}</span>
                </button>
                <span className="text-xs text-muted">used {usage[p.id] || 0}×</span>
                <button className="min-h-11 px-2 text-muted" onClick={() => useStore.getState().remove('bundlePair', p.id, { label: 'Pair removed' })} aria-label="Remove pair">
                  <Icon name="X" size={16} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
