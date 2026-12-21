import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { HashRouter } from 'react-router-dom';
import { CALM_QUOTES } from '../data/seed/quotes.js';
import { DUAS } from '../data/seed/duas.js';
import { NOTES_FROM_PAST_ME, SOMATIC_STEPS } from '../data/seed/notes.js';
import { shuffled, clockedOutOnTime, weeklyClockOuts, noteFor, isEvening } from '../store/selectors/calm.js';
import { useStore } from '../store/index.js';
import { seedBasics } from '../store/seed.js';
import { logShutdown } from '../components/shell/ShutdownRitual.jsx';
import { logCalmCheckIn } from '../components/calm/SomaticCheckIn.jsx';
import { speak, pickVoice } from '../lib/speech.js';
import { audioSupported } from '../lib/audio.js';
import SlowVoice, { NO_VOICE } from '../components/calm/SlowVoice.jsx';
import SoundMixer from '../components/calm/SoundMixer.jsx';
import CalmSanctuary, { openingSection } from '../components/shell/CalmSanctuary.jsx';
import ShutdownRitual from '../components/shell/ShutdownRitual.jsx';
import Today from '../rooms/today/Today.jsx';
import { useUi } from '../components/shell/uiStore.js';

const rec = (x, i) => ({ ...x, id: `id${i}`, deletedAt: null });

describe('opening section', () => {
  it('is Quote or Du’a & Dhikr, chosen fresh each time', () => {
    expect(openingSection(() => 0.1)).toBe('quote');
    expect(openingSection(() => 0.9)).toBe('dua');
    const seen = new Set(Array.from({ length: 200 }, () => openingSection()));
    expect([...seen].sort()).toEqual(['dua', 'quote']);
  });
});

describe('Sanctuary seeds', () => {
  it('has 40+ quotes, the bumblebee first, Qur’an and hadith marked verify', () => {
    expect(CALM_QUOTES.length).toBeGreaterThanOrEqual(40);
    expect(CALM_QUOTES[0].seedKey).toBe('bumblebee');
    for (const q of CALM_QUOTES) {
      if (/qur|hadith/i.test(q.author)) expect(q.verify).toBe(true);
      expect(q.text.length).toBeGreaterThan(0);
    }
    expect(new Set(CALM_QUOTES.map((q) => q.seedKey)).size).toBe(CALM_QUOTES.length);
  });

  it("has 25+ du'as and dhikr, each with Arabic, transliteration and meaning, all marked verify", () => {
    expect(DUAS.length).toBeGreaterThanOrEqual(25);
    for (const d of DUAS) {
      expect(d.arabic && d.transliteration && d.meaning).toBeTruthy();
      expect(d.verify).toBe(true);
      expect(['dua', 'dhikr']).toContain(d.kind);
    }
    expect(new Set(DUAS.map((d) => d.seedKey)).size).toBe(DUAS.length);
  });

  it('has the seeded Note from past me and four somatic steps in order', () => {
    expect(NOTES_FROM_PAST_ME[0].text).toMatch(/^Please stop for a moment/);
    expect(SOMATIC_STEPS.map((s) => s.title)).toEqual(['Throat', 'Chest', 'Belly', 'Fingertips']);
  });
});

describe('shuffle', () => {
  const list = CALM_QUOTES.map(rec);
  it('always keeps the bumblebee first, and keeps every quote', () => {
    for (const seed of [1, 2, 99, 123456]) {
      const out = shuffled(list, seed, { firstSeedKey: 'bumblebee' });
      expect(out[0].seedKey).toBe('bumblebee');
      expect(out).toHaveLength(list.length);
    }
    const a = shuffled(list, 1, { firstSeedKey: 'bumblebee' }).map((x) => x.id).join();
    const b = shuffled(list, 2, { firstSeedKey: 'bumblebee' }).map((x) => x.id).join();
    expect(a).not.toBe(b);
  });
  it('favourites only, falling back to all when none are hearted', () => {
    const withFav = list.map((x, i) => ({ ...x, favourite: i === 3 || i === 5 }));
    expect(shuffled(withFav, 1, { favouritesOnly: true })).toHaveLength(2);
    expect(shuffled(list, 1, { favouritesOnly: true })).toHaveLength(list.length);
  });
  it('skips removed items', () => {
    const gone = list.map((x, i) => (i === 2 ? { ...x, deletedAt: 'x' } : x));
    expect(shuffled(gone, 1)).toHaveLength(list.length - 1);
  });
});

describe('clock-out kindness metric', () => {
  const at = (h, m, day = 4) => new Date(2026, 11, day, h, m).toISOString();
  it('on time means by the clock-out time, with 15 minutes of grace', () => {
    expect(clockedOutOnTime({ shutdownDone: true, shutdownAt: at(21, 20), clockOutTarget: '21:30' })).toBe(true);
    expect(clockedOutOnTime({ shutdownDone: true, shutdownAt: at(21, 44), clockOutTarget: '21:30' })).toBe(true);
    expect(clockedOutOnTime({ shutdownDone: true, shutdownAt: at(22, 30), clockOutTarget: '21:30' })).toBe(false);
    expect(clockedOutOnTime({ shutdownDone: true, shutdownAt: at(0, 30, 5), clockOutTarget: '21:30' })).toBe(false);
    expect(clockedOutOnTime({ shutdownDone: false })).toBe(false);
    expect(clockedOutOnTime(undefined)).toBe(false);
  });
  it('counts weeks Monday to Sunday', () => {
    const dayLog = {
      a: { id: 'a', date: '2026-12-01', shutdownDone: true, shutdownAt: new Date(2026, 11, 1, 21, 0).toISOString(), clockOutTarget: '21:30', deletedAt: null },
      b: { id: 'b', date: '2026-12-02', shutdownDone: true, shutdownAt: new Date(2026, 11, 2, 23, 0).toISOString(), clockOutTarget: '21:30', deletedAt: null },
      c: { id: 'c', date: '2026-11-25', shutdownDone: true, deletedAt: null },
    };
    const weeks = weeklyClockOuts({ dayLog }, '2026-12-04', 3);
    expect(weeks).toHaveLength(3);
    expect(weeks[2]).toMatchObject({ week: '2026-11-30', onTime: 1, later: 1, nights: 5 });
    expect(weeks[1]).toMatchObject({ week: '2026-11-23', onTime: 1, later: 0 });
  });
  it('evening starts at clock-out or once the ritual is done', () => {
    expect(isEvening({}, 30)).toBe(false);
    expect(isEvening({}, 0)).toBe(true);
    expect(isEvening({ shutdownDone: true }, 120)).toBe(true);
  });
});

describe('voice and sound fall back gently', () => {
  it('speak never throws without speech support', () => {
    expect(speak('hello', null)).toBe(false);
    expect(pickVoice([])).toBeNull();
    const voices = [{ voiceURI: 'a', lang: 'fr-FR' }, { voiceURI: 'b', lang: 'en-GB' }];
    expect(pickVoice(voices, 'a').voiceURI).toBe('a');
    expect(pickVoice(voices, 'zzz').voiceURI).toBe('b');
  });
  it('shows a gentle message when there are no voices or no Web Audio', async () => {
    expect(audioSupported()).toBe(false);
    render(<SoundMixer sound={{ supported: false }} />);
    expect(screen.getByText(/can't make the soundscapes/)).toBeTruthy();
    render(<SlowVoice readText="x" />);
    expect(await screen.findByText(NO_VOICE)).toBeTruthy();
  });
});

describe('Sanctuary, shutdown ritual and evening view', () => {
  beforeAll(async () => {
    globalThis.ResizeObserver ||= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 21, 10));
    await useStore.getState().init('calm-user');
    seedBasics();
  });

  it('seeds quotes, du’as and the note once', () => {
    const c = useStore.getState().collections;
    expect(Object.keys(c.quote)).toHaveLength(CALM_QUOTES.length);
    expect(Object.keys(c.dua)).toHaveLength(DUAS.length);
    expect(noteFor(c, 'calm')?.text).toMatch(/Please stop/);
    seedBasics();
    expect(Object.keys(useStore.getState().collections.quote)).toHaveLength(CALM_QUOTES.length);
  });

  const openSanctuary = (random) => {
    const spy = vi.spyOn(Math, 'random').mockReturnValue(random);
    act(() => useUi.getState().open('calm'));
    const view = render(
      <HashRouter>
        <CalmSanctuary />
      </HashRouter>
    );
    spy.mockRestore();
    return view;
  };

  it('opens on Quote or Du’a & Dhikr at random, the bumblebee first, and hearts a quote', () => {
    const first = openSanctuary(0.2);
    expect(screen.getByRole('tab', { name: /Quote/ }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText(/bumblebee cannot fly/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next quote' }));
    expect(screen.queryByText(/bumblebee cannot fly/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Previous quote' }));
    fireEvent.click(screen.getByRole('button', { name: /Add this quote to favourites/ }));
    const bee = Object.values(useStore.getState().collections.quote).find((q) => q.seedKey === 'bumblebee');
    expect(bee.favourite).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: "I'm okay now" }));
    expect(useUi.getState().calm).toBe(false);
    first.unmount();

    openSanctuary(0.8);
    expect(screen.getByRole('tab', { name: /Du'a & Dhikr/ }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getAllByText(/Verify before relying on this/).length).toBeGreaterThan(0);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(useUi.getState().calm).toBe(false);
  });

  it('one section at a time: tabs, arrow keys, < > and swipes move between them without clashing', () => {
    openSanctuary(0.2);
    const selected = () => screen.getAllByRole('tab').find((t) => t.getAttribute('aria-selected') === 'true').textContent;
    expect(screen.getAllByRole('tabpanel')).toHaveLength(1);
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(selected()).toMatch(/Du'a/);
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(selected()).toMatch(/Proof of progress/);
    fireEvent.click(screen.getByRole('button', { name: 'Next section' }));
    expect(selected()).toMatch(/Quote/);
    fireEvent.click(screen.getByRole('tab', { name: /Sound/ }));
    expect(screen.getByText(/can't make the soundscapes/)).toBeTruthy();
    // Swipe left on the card → next section; a swipe that starts on a slider would not count.
    const card = screen.getByRole('tabpanel');
    fireEvent.touchStart(card, { touches: [{ clientX: 300, clientY: 200 }] });
    fireEvent.touchEnd(card, { changedTouches: [{ clientX: 120, clientY: 210 }] });
    expect(selected()).toMatch(/Breathe/);
    fireEvent.touchStart(card, { touches: [{ clientX: 100, clientY: 200 }] });
    fireEvent.touchEnd(card, { changedTouches: [{ clientX: 300, clientY: 205 }] });
    expect(selected()).toMatch(/Sound/);
    // Arrow keys on a control (slider, menu, tick box) belong to that control.
    fireEvent.click(screen.getByRole('tab', { name: /Quote/ }));
    const slider = document.createElement('input');
    slider.type = 'range';
    screen.getByRole('tabpanel').appendChild(slider);
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(selected()).toMatch(/Quote/);
    slider.remove();
    // Clicking inside the card keeps it open; clicking the soft background closes it.
    fireEvent.click(card);
    expect(useUi.getState().calm).toBe(true);
    fireEvent.click(screen.getByRole('dialog', { name: 'Calm Sanctuary' }));
    expect(useUi.getState().calm).toBe(false);
  });

  it('the body check-in adds to today, never replacing earlier ones', () => {
    logCalmCheckIn(2, '2026-12-04');
    logCalmCheckIn(4, '2026-12-04');
    const log = Object.values(useStore.getState().collections.dayLog).find((d) => d.date === '2026-12-04');
    expect(log.calmCheckIns.map((c) => c.feel)).toEqual([2, 4]);
  });

  it('the shutdown ritual saves tomorrow’s Top 3 and logs the night', () => {
    act(() => useUi.getState().open('shutdown'));
    render(<ShutdownRitual />);
    fireEvent.change(screen.getByLabelText("Tomorrow's top 1"), { target: { value: 'Open one course' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    fireEvent.change(screen.getByLabelText('Thoughts to park for tomorrow'), { target: { value: 'Email the lab' } });
    fireEvent.click(screen.getByRole('button', { name: "I'm off duty" }));
    expect(screen.getByText('You did enough today. Rest is ibadah too.')).toBeTruthy();
    const logs = Object.values(useStore.getState().collections.dayLog);
    expect(logs.find((d) => d.date === '2026-12-05').top3[0]).toBe('Open one course');
    const tonight = logs.find((d) => d.date === '2026-12-04');
    expect(tonight.shutdownDone).toBe(true);
    expect(clockedOutOnTime(tonight)).toBe(true);
    expect(Object.values(useStore.getState().collections.task).some((t) => t.title === 'Email the lab' && t.list === 'parking')).toBe(true);
  });

  it('after the ritual, Today is the calm evening view, and tasks wait behind "Peek anyway"', () => {
    render(
      <HashRouter>
        <Today />
      </HashRouter>
    );
    expect(screen.getByRole('heading', { level: 1, name: 'This Evening' })).toBeTruthy();
    expect(screen.queryByText('Eisenhower Matrix')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Peek anyway' }));
    expect(screen.getByText("Today's Habits")).toBeTruthy();
  });

  it('logShutdown keeps the target time it was done against', () => {
    logShutdown('2026-12-03', '22:00', new Date(2026, 11, 3, 21, 55));
    const log = Object.values(useStore.getState().collections.dayLog).find((d) => d.date === '2026-12-03');
    expect(log).toMatchObject({ shutdownDone: true, clockOutTarget: '22:00' });
  });
});
