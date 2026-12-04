import { useEffect, useState } from 'react';
import { useFocus } from './focusStore.js';
import Button from '../ui/Button.jsx';
import { Icon } from '../ui/RoomIcon.jsx';

function remaining(r) {
  return Math.max(0, Date.parse(r.start) + r.minutes * 60000 - Date.now());
}

const mmss = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/** A small floating timer while focus is running, and the gold reveal when it ends. */
export default function FocusTimer() {
  const { running, finished, complete, cancel, dismiss } = useFocus();
  const [, tick] = useState(0);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      if (remaining(running) <= 0) complete();
      tick((n) => n + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [running, complete]);

  return (
    <>
      {running && (
        <div role="timer" aria-live="off" className="anim-rise fixed bottom-36 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-ink shadow-lg md:bottom-6">
          <Icon name="Hourglass" className="text-accent" />
          <span className="font-semibold tabular-nums">{mmss(remaining(running))}</span>
          <span className="hidden max-w-40 truncate text-sm text-muted sm:inline">{running.link?.label || running.bundle?.shouldDo || 'Focus'}</span>
          <button className="min-h-11 rounded-full px-2 text-sm text-accent" onClick={() => complete({ early: true })}>
            Done
          </button>
          <button className="min-h-11 rounded-full px-2 text-sm text-muted" onClick={cancel} aria-label="Stop the timer without logging">
            ✕
          </button>
        </div>
      )}
      {finished && (
        <div role="dialog" aria-modal="true" aria-label="Focus finished" className="fixed inset-0 z-[65] flex items-center justify-center bg-black/50 p-6">
          <div className="anim-rise flex max-w-md flex-col items-center gap-4 rounded-soft border border-[#D4AF37] bg-[#2a070d] p-8 text-center text-[#f6e9d0] shadow-2xl">
            <p className="font-heading text-3xl">You did it.</p>
            <p>{finished.minutes} minutes of focus, logged.</p>
            {finished.bundle?.wantTo && (
              <div className="reward-reveal rounded-2xl border border-[#D4AF37] bg-[#4A0E17] px-6 py-4">
                <p className="text-sm uppercase tracking-widest text-[#D4AF37]">Your reward is unlocked</p>
                <p className="flex items-center justify-center gap-2 font-heading text-2xl text-[#D4AF37]"><Icon name="Sparkles" size={22} /> {finished.bundle.wantTo}</p>
              </div>
            )}
            <Button onClick={dismiss} autoFocus>
              Lovely
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
