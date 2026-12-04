import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSoundscape, countdownText } from '../components/calm/useSoundscape.js';
import { SLEEP_OPTIONS, DEFAULT_SLEEP, sleepSeconds, fadeSecondsFor } from '../lib/audio.js';

function fakeMixer() {
  const m = { setVolume: vi.fn(), fadeOut: vi.fn(), stopAll: vi.fn(), close: vi.fn() };
  return { m, make: () => m };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('sleep timer choices', () => {
  it('offers 15 seconds (the default), 5, 15, 30, 60 minutes and until I stop', () => {
    expect(DEFAULT_SLEEP).toBe('15s');
    expect(SLEEP_OPTIONS.map((o) => o.seconds)).toEqual([15, 300, 900, 1800, 3600, null]);
    expect(SLEEP_OPTIONS.at(-1).label).toBe('Until I stop');
    expect(sleepSeconds('nope')).toBe(15);
    expect(fadeSecondsFor(15)).toBe(3);
    expect(fadeSecondsFor(3600)).toBe(30);
  });
  it('writes the countdown gently', () => {
    expect(countdownText(12)).toBe('0:12');
    expect(countdownText(299)).toBe('4:59');
    expect(countdownText(null)).toBe('');
  });
});

describe('every sound stops on its own', () => {
  it('fades out and stops 15 seconds after it starts, by default', () => {
    const { m, make } = fakeMixer();
    const { result } = renderHook(() => useSoundscape({ makeMixer: make, supported: true }));
    act(() => result.current.toggle('rain'));
    expect(m.setVolume).toHaveBeenCalledWith('rain', 0.5);
    expect(result.current.playing).toBe(true);
    expect(result.current.remaining).toBe(15);
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.remaining).toBe(10);
    act(() => vi.advanceTimersByTime(7000));
    expect(m.fadeOut).toHaveBeenCalledWith(3);
    expect(result.current.playing).toBe(true);
    act(() => vi.advanceTimersByTime(3000));
    expect(m.stopAll).toHaveBeenCalled();
    expect(result.current.playing).toBe(false);
    expect(result.current.vols.rain).toBe(0);
  });

  it('starting another sound gives the mix a fresh 15 seconds', () => {
    const { m, make } = fakeMixer();
    const { result } = renderHook(() => useSoundscape({ makeMixer: make, supported: true }));
    act(() => result.current.toggle('rain'));
    act(() => vi.advanceTimersByTime(10000));
    act(() => result.current.toggle('wind'));
    act(() => vi.advanceTimersByTime(10000));
    expect(result.current.playing).toBe(true);
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.playing).toBe(false);
    expect(m.stopAll).toHaveBeenCalledTimes(1);
  });

  for (const [key, minutes] of [['5m', 5], ['15m', 15], ['30m', 30], ['60m', 60]]) {
    it(`plays for ${minutes} minutes when she chooses it`, () => {
      const { make } = fakeMixer();
      const { result } = renderHook(() => useSoundscape({ makeMixer: make, supported: true }));
      act(() => result.current.chooseSleep(key));
      act(() => result.current.toggle('bowl'));
      expect(result.current.remaining).toBe(minutes * 60);
      act(() => vi.advanceTimersByTime(minutes * 60000 - 1000));
      expect(result.current.playing).toBe(true);
      act(() => vi.advanceTimersByTime(1000));
      expect(result.current.playing).toBe(false);
    });
  }

  it('changing the timer while playing restarts the countdown; "Until I stop" never ends on its own', () => {
    const { m, make } = fakeMixer();
    const { result } = renderHook(() => useSoundscape({ makeMixer: make, supported: true }));
    act(() => result.current.toggle('brown'));
    act(() => vi.advanceTimersByTime(10000));
    act(() => result.current.chooseSleep('forever'));
    expect(result.current.remaining).toBeNull();
    act(() => vi.advanceTimersByTime(3 * 3600 * 1000));
    expect(result.current.playing).toBe(true);
    expect(m.fadeOut).not.toHaveBeenCalled();
    act(() => result.current.stopAll());
    expect(result.current.playing).toBe(false);
  });

  it('closing the Sanctuary stops everything', () => {
    const { m, make } = fakeMixer();
    const { result, unmount } = renderHook(() => useSoundscape({ makeMixer: make, supported: true }));
    act(() => result.current.toggle('rain'));
    unmount();
    expect(m.close).toHaveBeenCalled();
  });
});
