import { useState } from 'react';
import { useSettings } from '../../store/hooks.js';
import { useStore } from '../../store/index.js';
import { inputClass } from '../ui/Field.jsx';
import { Icon } from '../ui/RoomIcon.jsx';
import { DEFAULT_SETTINGS } from '../../config/app.js';

/** One gentle alternative, never the same as the last one when there's a choice. */
export function pickRedirect(list, last = null, random = Math.random) {
  const pool = list.length > 1 ? list.filter((x) => x !== last) : list;
  return pool.length ? pool[Math.floor(random() * pool.length)] : null;
}

/**
 * Pause & Redirect, for the moment before numbing out: first one physical reset and nothing else,
 * then (only after "Okay, done") one gentle alternative from her own list. Few choices on purpose.
 */
export default function PauseRedirect() {
  const calm = useSettings().calm || {};
  const list = calm.redirects?.length ? calm.redirects : DEFAULT_SETTINGS.calm.redirects;
  const save = (redirects) => useStore.getState().setSingleton('settings', { calm: { ...calm, redirects } });
  const [step, setStep] = useState(1);
  const [pick, setPick] = useState(null);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState('');

  if (editing) {
    return (
      <div className="flex w-full flex-col gap-2">
        <h2 className="font-heading text-2xl">My Gentle Alternatives</h2>
        <ul className="flex flex-col gap-1">
          {list.map((x) => (
            <li key={x} className="flex items-center gap-2 rounded-xl bg-surface-2 px-3">
              <span className="flex-1 py-2 text-sm">{x}</span>
              <button type="button" className="min-h-11 min-w-11" aria-label={`Remove ${x}`} onClick={() => save(list.filter((y) => y !== x))}>
                <Icon name="X" size={16} />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const t = adding.trim();
            if (t && !list.includes(t)) save([...list, t]);
            setAdding('');
          }}
        >
          <label htmlFor="redirect-add" className="sr-only">
            Add an alternative
          </label>
          <input id="redirect-add" className={`${inputClass} min-w-0 flex-1`} placeholder="e.g. Water the plants" value={adding} onChange={(e) => setAdding(e.target.value)} />
          <button type="submit" className="min-h-11 rounded-full bg-surface-2 px-4 text-ink">
            Add
          </button>
        </form>
        <button type="button" onClick={() => setEditing(false)} className="min-h-11 self-start rounded-full bg-accent px-5 font-semibold text-accent-ink">
          Done
        </button>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div className="anim-rise text-center">
        <p className="text-xs uppercase tracking-widest text-muted">Pause</p>
        <h2 className="font-heading text-3xl">Sit up. Open the curtains. Sip some water.</h2>
        <p className="mx-auto mt-2 max-w-md text-muted">Only this, for now. Nothing else to decide yet.</p>
        <button type="button" onClick={() => setStep(2)} className="mt-4 min-h-11 rounded-full bg-accent px-6 font-semibold text-accent-ink" autoFocus>
          Okay, done
        </button>
      </div>
    );
  }

  return (
    <div className="anim-rise text-center">
      <p className="text-xs uppercase tracking-widest text-muted">Redirect</p>
      {pick ? (
        <>
          <h2 className="font-heading text-3xl">{pick}</h2>
          <p className="mx-auto mt-2 max-w-md text-muted">Just this one. Small is the point.</p>
        </>
      ) : (
        <h2 className="font-heading text-2xl">Ready for one gentle thing?</h2>
      )}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => setPick(pickRedirect(list, pick))} className="min-h-11 rounded-full bg-accent px-6 font-semibold text-accent-ink">
          {pick ? 'Spin again' : 'Spin 1 gentle alternative'}
        </button>
        <button type="button" onClick={() => (setStep(1), setPick(null))} className="min-h-11 rounded-full bg-surface-2 px-4 text-ink">
          Start over
        </button>
      </div>
      <button type="button" onClick={() => setEditing(true)} className="mt-3 min-h-11 text-sm text-muted underline underline-offset-4">
        Edit my list
      </button>
    </div>
  );
}
