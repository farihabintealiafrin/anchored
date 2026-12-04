// The slow voice. Uses the voices her device already has (no network).
// Her chosen voice is remembered on this device only (voices differ per device).
const KEY = 'anchored-voice';
export const SLOW_RATE = 0.75;

export function speechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
}

/** Resolves with the device's voices. Some browsers load them a moment later. */
export function loadVoices(timeoutMs = 1500) {
  if (!speechSupported()) return Promise.resolve([]);
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      synth.removeEventListener?.('voiceschanged', done);
      resolve(synth.getVoices());
    };
    synth.addEventListener?.('voiceschanged', done);
    setTimeout(done, timeoutMs);
  });
}

export function savedVoiceURI() {
  try {
    return localStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
}

export function saveVoiceURI(uri) {
  try {
    if (uri) localStorage.setItem(KEY, uri);
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: fine, it just won't be remembered */
  }
}

/** Pick her saved voice, else a gentle English one, else the first. */
export function pickVoice(voices, uri = savedVoiceURI()) {
  if (!voices.length) return null;
  return voices.find((v) => v.voiceURI === uri) || voices.find((v) => v.lang?.startsWith('en') && v.default) || voices.find((v) => v.lang?.startsWith('en')) || voices[0];
}

/** Speak slowly. Returns false (never throws) if the device can't. */
export function speak(text, voice, { rate = SLOW_RATE, onEnd } = {}) {
  if (!speechSupported() || !text) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new window.SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.rate = rate;
    u.pitch = 0.95;
    u.onend = () => onEnd?.();
    u.onerror = () => onEnd?.();
    synth.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (speechSupported()) window.speechSynthesis.cancel();
}
