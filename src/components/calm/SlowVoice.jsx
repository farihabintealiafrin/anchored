import { useEffect, useState } from 'react';
import { loadVoices, pickVoice, saveVoiceURI, speak, stopSpeaking, speechSupported } from '../../lib/speech.js';
import { GUIDED_SCRIPT } from '../../data/seed/notes.js';
import { Icon } from '../ui/RoomIcon.jsx';

/** Hook: the device's voices and her choice (remembered on this device). */
export function useVoices() {
  const [voices, setVoices] = useState([]);
  const [ready, setReady] = useState(false);
  const [voice, setVoice] = useState(null);
  useEffect(() => {
    let alive = true;
    loadVoices().then((v) => {
      if (!alive) return;
      setVoices(v);
      setVoice(pickVoice(v));
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  const choose = (uri) => {
    saveVoiceURI(uri);
    setVoice(pickVoice(voices, uri));
  };
  return { voices, voice, choose, ready, available: speechSupported() && voices.length > 0 };
}

export const NO_VOICE = "Your device doesn't offer a reading voice right now. That's okay. Read it slowly to yourself, in your own kind voice.";

/** Voice picker plus "read the guided script". `readText` lets the Sanctuary read the current quote too. */
export default function SlowVoice({ readText, readLabel = 'Read this quote' }) {
  const { voices, voice, choose, ready, available } = useVoices();
  const [speaking, setSpeaking] = useState(false);
  if (!ready) return <p className="text-sm text-muted">Looking for your device's voices…</p>;
  if (!available) return <p className="text-sm text-muted">{NO_VOICE}</p>;

  const say = (text) => setSpeaking(speak(text, voice, { onEnd: () => setSpeaking(false) }));
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Voice
        <select value={voice?.voiceURI || ''} onChange={(e) => choose(e.target.value)} className="min-h-11 rounded-xl border border-line px-3 font-normal">
          {voices.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => say(GUIDED_SCRIPT)} className="flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-ink">
          <Icon name="Headphones" size={16} /> Guided pause
        </button>
        {readText && (
          <button type="button" onClick={() => say(readText)} className="flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-ink">
            <Icon name="Volume2" size={16} /> {readLabel}
          </button>
        )}
        {speaking && (
          <button type="button" onClick={() => (stopSpeaking(), setSpeaking(false))} className="min-h-11 rounded-full bg-surface-2 px-4 text-ink">
            Stop
          </button>
        )}
      </div>
      <p className="text-xs text-muted">Reads once, slowly, then stops on its own. Your voice choice stays on this device.</p>
    </div>
  );
}
