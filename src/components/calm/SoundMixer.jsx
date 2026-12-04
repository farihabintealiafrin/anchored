import { useEffect, useRef, useState } from 'react';
import { SOUNDS, audioSupported, createMixer } from '../../lib/audio.js';

const TIMERS = [0, 10, 20, 30, 45, 60];

/** Mix rain, a singing bowl, brown noise and wind, each with its own volume. Offline, no files. */
export default function SoundMixer({ mixerRef }) {
  const local = useRef(null);
  const mixer = mixerRef || local;
  const [vols, setVols] = useState(() => Object.fromEntries(SOUNDS.map((s) => [s.key, 0])));
  const [timer, setTimer] = useState(0);
  const [endsAt, setEndsAt] = useState(null);
  const supported = audioSupported();

  useEffect(() => {
    if (!mixer.current && supported) mixer.current = createMixer();
    return () => {
      if (!mixerRef) mixer.current?.close();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!supported) {
    return <p className="text-sm text-muted">This browser can't make the soundscapes, and that's alright. The quiet is here too.</p>;
  }

  function setVol(key, v) {
    setVols((x) => ({ ...x, [key]: v }));
    mixer.current?.setVolume(key, v / 100);
  }
  function toggle(key) {
    setVol(key, vols[key] > 0 ? 0 : 50);
  }
  function stopAll() {
    SOUNDS.forEach((s) => setVol(s.key, 0));
    mixer.current?.setSleepTimer(0);
    setTimer(0);
    setEndsAt(null);
  }
  function chooseTimer(m) {
    setTimer(m);
    const end = mixer.current?.setSleepTimer(m, () => {
      setVols(Object.fromEntries(SOUNDS.map((s) => [s.key, 0])));
      setTimer(0);
      setEndsAt(null);
    });
    setEndsAt(end || null);
  }

  const anyOn = Object.values(vols).some((v) => v > 0);
  return (
    <div className="flex flex-col gap-3">
      {SOUNDS.map((s) => (
        <div key={s.key} className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => toggle(s.key)}
            aria-pressed={vols[s.key] > 0}
            className={`min-h-11 w-40 shrink-0 rounded-full px-3 text-left text-sm ${vols[s.key] > 0 ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink'}`}
          >
            {s.icon} {s.label}
          </button>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={vols[s.key]}
            onChange={(e) => setVol(s.key, Number(e.target.value))}
            aria-label={`${s.label} volume`}
            className="h-11 min-w-0 flex-1 accent-[var(--accent)]"
          />
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          Sleep timer
          <select value={timer} onChange={(e) => chooseTimer(Number(e.target.value))} className="min-h-11 rounded-xl border border-line px-3">
            {TIMERS.map((m) => (
              <option key={m} value={m}>
                {m ? `${m} minutes` : 'Off'}
              </option>
            ))}
          </select>
        </label>
        {endsAt && <span className="text-sm text-muted">Fades out softly around {new Date(endsAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>}
        {anyOn && (
          <button type="button" onClick={stopAll} className="min-h-11 rounded-full bg-surface-2 px-4 text-sm text-ink">
            Quiet everything
          </button>
        )}
      </div>
    </div>
  );
}
