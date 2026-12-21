import { useState } from 'react';
import { SOMATIC_STEPS } from '../../data/seed/notes.js';
import { useStore } from '../../store/index.js';
import { dayKey } from '../../lib/dates.js';

const FEELINGS = [
  [1, 'Still heavy'],
  [2, 'A little lighter'],
  [3, 'Steadier'],
  [4, 'Calmer'],
  [5, 'Settled'],
];

/** Save a "how do you feel now" to today's day log, alongside any earlier ones today. */
export function logCalmCheckIn(feel, date = dayKey(new Date())) {
  const s = useStore.getState();
  const existing = Object.values(s.collections.dayLog || {}).find((d) => d.date === date && !d.deletedAt);
  const list = [...(existing?.calmCheckIns || []), { at: new Date().toISOString(), feel }];
  return s.upsertKeyed('dayLog', date, { date, calmCheckIns: list });
}

/**
 * The body map: tap Throat, Chest, Belly or Fingertips for that place's physical reset and a
 * one-line mantra, or walk through all four, one gentle prompt per screen. Then 1–5.
 */
export default function SomaticCheckIn({ onDone }) {
  const [step, setStep] = useState(-1);
  const [saved, setSaved] = useState(null);
  const [area, setArea] = useState(null); // a body-map area tapped on its own

  if (saved) {
    return (
      <div className="anim-rise text-center" role="status">
        <p className="font-heading text-2xl">Thank you for checking in with yourself.</p>
        <p className="text-muted">Saved to today, gently.</p>
        <button type="button" onClick={() => (setStep(-1), setSaved(null))} className="mt-3 min-h-11 rounded-full bg-surface-2 px-4 text-ink">
          Begin again
        </button>
      </div>
    );
  }

  if (area) {
    const a = SOMATIC_STEPS.find((x) => x.key === area);
    return (
      <div key={a.key} className="anim-rise text-center">
        <p className="text-xs uppercase tracking-widest text-muted">Body map</p>
        <h3 className="font-heading text-3xl">{a.title}</h3>
        <p className="mx-auto mt-2 max-w-md text-lg">{a.reset}</p>
        <p className="mx-auto mt-3 max-w-md font-heading text-xl italic text-muted">{a.mantra}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setArea(null)} className="min-h-11 rounded-full bg-surface-2 px-4 text-ink">
            Another place
          </button>
          <button type="button" onClick={() => (setArea(null), setStep(SOMATIC_STEPS.length))} className="min-h-11 rounded-full bg-accent px-6 font-semibold text-accent-ink" autoFocus>
            Done
          </button>
        </div>
      </div>
    );
  }

  if (step < 0) {
    return (
      <div className="text-center">
        <p className="mb-3 text-muted">Where do you feel it most? Tap one place for its reset.</p>
        <ul className="mx-auto mb-4 grid max-w-sm grid-cols-2 gap-2">
          {SOMATIC_STEPS.map((a) => (
            <li key={a.key}>
              <button type="button" onClick={() => setArea(a.key)} className="flex min-h-14 w-full items-center justify-center rounded-2xl bg-surface-2 px-3 font-heading text-xl text-ink hover:bg-line">
                {a.title}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setStep(0)} className="min-h-11 rounded-full px-4 text-sm text-muted underline underline-offset-4">
          Or walk through all four, one at a time
        </button>
      </div>
    );
  }

  if (step < SOMATIC_STEPS.length) {
    const s = SOMATIC_STEPS[step];
    return (
      <div key={s.key} className="anim-rise text-center">
        <p className="text-xs uppercase tracking-widest text-muted">
          {step + 1} of {SOMATIC_STEPS.length}
        </p>
        <h3 className="font-heading text-3xl">{s.title}</h3>
        <p className="mx-auto mt-2 max-w-md text-lg">{s.prompt}</p>
        <div className="mt-4 flex justify-center gap-2">
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)} className="min-h-11 rounded-full bg-surface-2 px-4 text-ink">
              Back
            </button>
          )}
          <button type="button" onClick={() => setStep(step + 1)} className="min-h-11 rounded-full bg-accent px-6 font-semibold text-accent-ink" autoFocus>
            {step === SOMATIC_STEPS.length - 1 ? 'Done noticing' : 'Next'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <fieldset className="anim-rise text-center">
      <legend className="mx-auto mb-3 font-heading text-2xl">How do you feel now?</legend>
      <div className="flex flex-wrap justify-center gap-2">
        {FEELINGS.map(([n, label]) => (
          <button
            key={n}
            type="button"
            onClick={() => {
              logCalmCheckIn(n);
              setSaved(n);
              onDone?.(n);
            }}
            className="flex min-h-14 min-w-14 flex-col items-center justify-center rounded-2xl bg-surface-2 px-3 py-2 text-ink hover:bg-line"
          >
            <span className="text-xl font-semibold">{n}</span>
            <span className="text-xs text-muted">{label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
