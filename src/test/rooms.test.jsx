import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { HashRouter } from 'react-router-dom';
import { useStore } from '../store/index.js';
import { seedBasics, seedChosen } from '../store/seed.js';
import Today from '../rooms/today/Today.jsx';
import Goals from '../rooms/goals/Goals.jsx';
import { dayKey } from '../lib/dates.js';

beforeAll(async () => {
  // Mid-morning, so Today shows its daytime view whatever time the tests run.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 4, 10, 0));
  globalThis.ResizeObserver ||= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  await useStore.getState().init('rooms-user');
  seedBasics();
  seedChosen(['quran', 'prayers', 'reading']);
});

const wrap = (ui) => render(<HashRouter>{ui}</HashRouter>);

describe('rooms render from the one store', () => {
  it('seeds are added once, even if run twice', () => {
    const before = Object.keys(useStore.getState().collections.dayModeTemplate).length;
    seedBasics();
    expect(Object.keys(useStore.getState().collections.dayModeTemplate).length).toBe(before);
    expect(before).toBe(5);
  });

  it('Today shows modes, schedule and habits, with the matrix on its own tab', () => {
    window.location.hash = '#/';
    const { unmount } = wrap(<Today />);
    expect(screen.getByText('Period / Low-Energy Day')).toBeTruthy();
    expect(screen.queryByText('Eisenhower Matrix')).toBeNull();
    expect(screen.getAllByText('Reading').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'Priorities & rewards' })).toBeTruthy();
    unmount();
    window.location.hash = '#/focus';
    wrap(<Today />);
    expect(screen.getByText('Eisenhower Matrix')).toBeTruthy();
    expect(screen.getByText(/Temptation bundl/i)).toBeTruthy();
    window.location.hash = '#/';
  });

  it('ticking a habit on Today writes one check-in for today', () => {
    wrap(<Today />);
    const btn = screen.getByRole('button', { name: /^Reading: not yet/ });
    act(() => {
      fireEvent.click(btn);
    });
    const entries = Object.values(useStore.getState().collections.habitEntry).filter((e) => e.date === dayKey());
    expect(entries).toHaveLength(1);
    expect(entries[0].level).toBe('full');
  });

  it('Period mode rests prayers and switches habits to floors', () => {
    wrap(<Today />);
    act(() => {
      fireEvent.click(screen.getByRole('radio', { name: /Period \/ Low-Energy Day/ }));
    });
    expect(screen.getAllByText(/You are excused, and still loved/).length).toBeGreaterThan(0);
    expect(screen.getByText(/5 Prayers: resting today/)).toBeTruthy();
  });

  it('Goals board shows example goals by area', () => {
    wrap(<Goals />);
    expect(screen.getAllByText(/edit me/).length).toBeGreaterThan(0);
    expect(screen.getByText('Learn to do · Learn to NOT do')).toBeTruthy();
  });
});
