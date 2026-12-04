import { useEffect, useState } from 'react';
import Modal from '../ui/Modal.jsx';
import Button from '../ui/Button.jsx';
import { inputClass } from '../ui/Field.jsx';
import { useUi } from './uiStore.js';
import { useStore } from '../../store/index.js';
import { useClockOut, useDayLog, setDay } from '../../store/useDerived.js';
import { shiftKey } from '../../lib/days.js';
import { Icon } from '../ui/RoomIcon.jsx';

export const CLOSING_LINE = 'You did enough today. Rest is ibadah too.';

const WORK_CLOSED = ['Work tabs and apps closed', "Today's notes saved where tomorrow-you will find them", 'Laptop shut, or set aside'];

/** Log the ritual on the night it belongs to. Saved once; doing it again just updates the time. */
export function logShutdown(nightKey, clockOutTarget, at = new Date()) {
  return setDay(nightKey, { shutdownDone: true, shutdownAt: at.toISOString(), clockOutTarget });
}

/** ① Tomorrow's Top 3 → ② tabs and work closed → ③ mind off-duty → a closing screen. */
export default function ShutdownRitual() {
  const { shutdown, close } = useUi();
  if (!shutdown) return null;
  return <Ritual onClose={() => close('shutdown')} />;
}

function Ritual({ onClose }) {
  const { nightKey, clockOutTime } = useClockOut();
  const tomorrow = shiftKey(nightKey, 1);
  const tomorrowLog = useDayLog(tomorrow);
  const [step, setStep] = useState(0);
  const [top, setTop] = useState(() => tomorrowLog.top3 || ['', '', '']);
  const [closed, setClosed] = useState([false, false, false]);
  const [parked, setParked] = useState('');

  useEffect(() => {
    if (step === 3) logShutdown(nightKey, clockOutTime);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  function saveTop() {
    const clean = top.map((t) => t.trim());
    if (clean.some(Boolean)) setDay(tomorrow, { top3: clean, top3Done: tomorrowLog.top3Done || [false, false, false] });
    setStep(1);
  }

  function offDuty() {
    const lines = parked
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    lines.forEach((title) => useStore.getState().add('task', { title, list: 'parking', done: false }));
    setStep(3);
  }

  const steps = ["Tomorrow's Top 3", 'Tabs and work closed', 'Mind off-duty'];
  return (
    <Modal open onClose={onClose} title={step < 3 ? 'Shutdown ritual' : 'Clocked out'} variant="sheet">
      {step < 3 && (
        <ol className="mb-4 flex gap-2 text-xs text-muted" aria-label="Steps">
          {steps.map((s, i) => (
            <li key={s} aria-current={i === step ? 'step' : undefined} className={`flex-1 rounded-full px-2 py-1 text-center ${i === step ? 'bg-accent text-accent-ink' : 'bg-surface-2'}`}>
              {i + 1}. {s}
            </li>
          ))}
        </ol>
      )}

      {step === 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-muted">Three things for tomorrow, so your mind can put them down tonight.</p>
          {[0, 1, 2].map((i) => (
            <input
              key={i}
              className={inputClass}
              value={top[i] || ''}
              onChange={(e) => setTop((t) => Object.assign([...t], { [i]: e.target.value }))}
              placeholder={['The one that matters most', 'Something for growth', 'Something kind'][i]}
              aria-label={`Tomorrow's top ${i + 1}`}
            />
          ))}
          <Button onClick={saveTop}>Next</Button>
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-col gap-2">
          <p className="mb-1 text-muted">Close the doors gently. Tick what feels true.</p>
          {WORK_CLOSED.map((label, i) => (
            <label key={label} className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                className="h-5 w-5 accent-[var(--accent)]"
                checked={closed[i]}
                onChange={(e) => setClosed((c) => Object.assign([...c], { [i]: e.target.checked }))}
              />
              {label}
            </label>
          ))}
          <div className="mt-2 flex gap-2">
            <Button variant="ghost" onClick={() => setStep(0)}>
              Back
            </Button>
            <Button onClick={() => setStep(2)}>{closed.every(Boolean) ? 'Next' : 'Good enough, next'}</Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-3">
          <p className="text-muted">Anything still buzzing? Park it here. It will wait for you in the Parking Lot.</p>
          <textarea className={inputClass} rows={3} value={parked} onChange={(e) => setParked(e.target.value)} placeholder="One thought per line (optional)" aria-label="Thoughts to park for tomorrow" />
          <p className="text-sm">Say it softly to yourself: “I am off duty now.”</p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button onClick={offDuty}>I'm off duty</Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="anim-rise flex flex-col items-center gap-4 py-6 text-center" role="status">
          <Icon name="MoonStar" size={44} className="text-accent" />
          <p className="font-heading text-3xl leading-snug">{CLOSING_LINE}</p>
          <p className="text-muted">Today switches to its evening view now. Sleep well.</p>
          <Button onClick={onClose}>Goodnight</Button>
        </div>
      )}
    </Modal>
  );
}
