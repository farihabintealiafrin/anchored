import { useCallback, useEffect, useRef, useState } from 'react';
import { SOUNDS, DEFAULT_SLEEP, audioSupported, createMixer, fadeSecondsFor, sleepSeconds } from '../../lib/audio.js';

const silent = () => Object.fromEntries(SOUNDS.map((s) => [s.key, 0]));

/**
 * The Sanctuary's sound state. It lives above the sections, so sounds keep playing while she
 * moves between them. Every sound fades out and stops on its own: after 15 seconds by default,
 * or after the sleep timer she picks ("Until I stop" never ends on its own).
 * A fresh Sanctuary starts from the defaults again (nothing is remembered between openings).
 */
export function useSoundscape({ makeMixer = createMixer, supported = audioSupported() } = {}) {
  const mixer = useRef(null);
  const timers = useRef([]);
  const [vols, setVols] = useState(silent);
  const [sleepKey, setSleepKey] = useState(DEFAULT_SLEEP);
  const [endsAt, setEndsAt] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const playing = Object.values(vols).some((v) => v > 0);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const ensure = () => {
    if (!mixer.current && supported) mixer.current = makeMixer();
    return mixer.current;
  };

  const finish = useCallback(() => {
    clearTimers();
    mixer.current?.stopAll();
    setVols(silent());
    setEndsAt(null);
  }, []);

  const startCountdown = useCallback(
    (key) => {
      clearTimers();
      const seconds = sleepSeconds(key);
      if (!seconds) {
        setEndsAt(null);
        return;
      }
      const fade = fadeSecondsFor(seconds);
      setEndsAt(Date.now() + seconds * 1000);
      setNow(Date.now());
      timers.current.push(setTimeout(() => mixer.current?.fadeOut(fade), (seconds - fade) * 1000));
      timers.current.push(setTimeout(finish, seconds * 1000));
    },
    [finish]
  );

  // A gentle once-a-second tick for the countdown, only while something plays.
  useEffect(() => {
    if (!playing || !endsAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [playing, endsAt]);

  useEffect(
    () => () => {
      clearTimers();
      mixer.current?.close();
      mixer.current = null;
    },
    []
  );

  function setVolume(key, value) {
    const m = ensure();
    if (!m) return;
    const startingNew = value > 0 && !(vols[key] > 0);
    setVols((v) => ({ ...v, [key]: value }));
    m.setVolume(key, value / 100);
    const stillPlaying = Object.entries({ ...vols, [key]: value }).some(([, v]) => v > 0);
    if (startingNew) startCountdown(sleepKey);
    else if (!stillPlaying) {
      clearTimers();
      setEndsAt(null);
    }
  }

  function chooseSleep(key) {
    setSleepKey(key);
    if (playing) startCountdown(key);
  }

  const remaining = endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : null;
  return {
    supported,
    vols,
    playing,
    sleepKey,
    remaining,
    setVolume,
    toggle: (key) => setVolume(key, vols[key] > 0 ? 0 : 50),
    chooseSleep,
    stopAll: finish,
    close: () => {
      clearTimers();
      mixer.current?.close();
      mixer.current = null;
    },
  };
}

/** "0:12", "4:59", "59:00" */
export function countdownText(seconds) {
  if (seconds === null || seconds === undefined) return '';
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}
