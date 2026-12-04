import { useEffect, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';

export const PATTERNS = {
  box: { label: 'Box 4-4-4-4', phases: [['Breathe in', 4, 1], ['Hold', 4, 1], ['Breathe out', 4, 0.55], ['Hold', 4, 0.55]] },
  '478': { label: '4-7-8', phases: [['Breathe in', 4, 1], ['Hold', 7, 1], ['Breathe out', 8, 0.55]] },
};

/** The breathing circle. With reduced motion it shows the words and a gentle count only. */
export default function Breathing({ pattern = 'box', onPattern }) {
  const reduced = useReducedMotion();
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [count, setCount] = useState(0);
  const phases = PATTERNS[pattern]?.phases || PATTERNS.box.phases;
  const [label, seconds, scale] = phases[step % phases.length];

  useEffect(() => {
    setStep(0);
    setCount(0);
  }, [pattern]);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setCount((c) => {
        if (c + 1 >= seconds) {
          setStep((s) => (s + 1) % phases.length);
          return 0;
        }
        return c + 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, seconds, phases.length]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex gap-1" role="group" aria-label="Breathing pattern">
        {['box', '478'].map((key) => [key, PATTERNS[key]]).map(([key, p]) => (
          <button
            key={key}
            type="button"
            aria-pressed={pattern === key}
            onClick={() => onPattern?.(key)}
            className={`min-h-11 rounded-full px-4 text-sm ${pattern === key ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink'}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="relative flex h-52 w-52 items-center justify-center" aria-hidden={reduced ? 'true' : undefined}>
        {!reduced && (
          <div
            className="absolute inset-0 rounded-full bg-accent/25"
            style={{ transform: `scale(${running ? scale : 0.7})`, transition: `transform ${running ? seconds : 0.4}s ease-in-out` }}
          />
        )}
        <div className="relative text-center" aria-live="polite">
          <p className="font-heading text-2xl text-ink">{running ? label : 'Ready when you are'}</p>
          {running && <p className="text-lg text-muted">{seconds - count}</p>}
        </div>
      </div>
      <button type="button" onClick={() => setRunning((r) => !r)} className="min-h-11 rounded-full bg-surface-2 px-6 font-semibold text-ink">
        {running ? 'Pause' : 'Start breathing'}
      </button>
    </div>
  );
}
