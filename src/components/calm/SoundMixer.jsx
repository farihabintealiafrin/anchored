import { SOUNDS, SLEEP_OPTIONS } from '../../lib/audio.js';
import { countdownText } from './useSoundscape.js';
import { Icon } from '../ui/RoomIcon.jsx';

/** Mix rain, a singing bowl, brown noise and wind, each with its own volume. Offline, no files. */
export default function SoundMixer({ sound }) {
  if (!sound.supported) {
    return <p className="text-sm text-muted">This browser can't make the soundscapes, and that's alright. The quiet is here too.</p>;
  }
  return (
    <div className="flex w-full flex-col gap-2">
      {SOUNDS.map((s) => (
        <div key={s.key} className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => sound.toggle(s.key)}
            aria-pressed={sound.vols[s.key] > 0}
            className={`flex min-h-11 w-36 shrink-0 items-center gap-2 rounded-full px-3 text-left text-sm ${sound.vols[s.key] > 0 ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink'}`}
          >
            <Icon name={s.icon} size={16} /> {s.label}
          </button>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={sound.vols[s.key]}
            onChange={(e) => sound.setVolume(s.key, Number(e.target.value))}
            aria-label={`${s.label} volume`}
            className="h-11 min-w-0 flex-1 accent-[var(--accent)]"
          />
        </div>
      ))}
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          Play for
          <select value={sound.sleepKey} onChange={(e) => sound.chooseSleep(e.target.value)} className="min-h-11 rounded-xl border border-line px-3">
            {SLEEP_OPTIONS.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        {sound.playing && (
          <button type="button" onClick={sound.stopAll} className="min-h-11 rounded-full bg-surface-2 px-4 text-sm text-ink">
            Quiet everything
          </button>
        )}
      </div>
      <p className="text-xs text-muted" aria-live="off">
        {sound.playing
          ? sound.remaining !== null
            ? `Fading out softly in ${countdownText(sound.remaining)}`
            : 'Playing until you stop it.'
          : 'Sounds play for 15 seconds unless you choose longer.'}
      </p>
    </div>
  );
}
