// Self-serve exams: add any exam with its own score parts, log whole mocks, archive when done.
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { useStore } from '../store/index.js';
import { seedBasics } from '../store/seed.js';
import { SCHEMA_VERSION, COLLECTIONS } from '../store/schema.js';
import { migrate } from '../store/migrations.js';
import { upcomingDeadlines } from '../store/selectors/today.js';
import { examFields, examStatus, examMocks, examLists, latestScores, cleanScore } from '../store/selectors/mind.js';
import { TEST_SECTIONS } from '../data/seed/mind.js';
import { buildExport, parseBackup } from '../lib/backup.js';
import Mind from '../rooms/mind/Mind.jsx';

const live = (c) => Object.values(useStore.getState().collections[c] || {}).filter((r) => !r.deletedAt);
const cols = () => useStore.getState().collections;
const s = () => useStore.getState();

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 16, 10, 0));
  globalThis.ResizeObserver ||= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  localStorage.clear();
  await s().init('exams-user');
  seedBasics();
});

const at = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/mind/*" element={<Mind />} />
      </Routes>
    </MemoryRouter>
  );

describe('exam selectors', () => {
  it('uses her own score parts, or the built-in ones for IELTS and GRE', () => {
    expect(examFields({ test: 'GRE' }, TEST_SECTIONS)).toEqual(['Total', 'Verbal', 'Quant', 'Writing']);
    expect(examFields({ test: 'NSU MSc', scoreFields: ['Total', ' Maths ', 'Maths'] }, TEST_SECTIONS)).toEqual(['Total', 'Maths']);
    expect(examFields({ test: 'Something' }, TEST_SECTIONS)).toEqual(['Total']);
  });

  it('keeps decimals for any exam and half bands for IELTS', () => {
    expect(cleanScore('72.456', 'NSU MSc')).toBe(72.46);
    expect(cleanScore('7.3', 'IELTS')).toBe(7.5);
  });

  it('counts an old exam with a real result as finished until she brings it back', () => {
    const plan = { id: 'p1', test: 'IELTS' };
    const c = { testResult: { r: { id: 'r', testPlanId: 'p1', date: '2026-11-01', scores: { Overall: 8 }, updatedAt: 'x' } } };
    expect(examStatus(plan, c)).toBe('archived');
    expect(examStatus({ ...plan, status: 'active' }, c)).toBe('active');
    expect(examStatus({ id: 'p2' }, c)).toBe('active');
  });

  it('reads old one-part practice rows as one mock per day, next to new whole mocks', () => {
    const c = {
      practiceScore: {
        a: { id: 'a', testPlanId: 'g', date: '2026-12-01', section: 'Quant', score: 160, updatedAt: 'x' },
        b: { id: 'b', testPlanId: 'g', date: '2026-12-01', section: 'Verbal', score: 155, updatedAt: 'x' },
        c: { id: 'c', testPlanId: 'g', date: '2026-12-08', source: 'PowerPrep', scores: { Total: 320, Quant: 164 }, takeaways: 'Slow on geometry', updatedAt: 'x' },
      },
    };
    const mocks = examMocks(c, 'g');
    expect(mocks).toHaveLength(2);
    expect(mocks[0]).toMatchObject({ legacy: true, scores: { Quant: 160, Verbal: 155 }, ids: ['a', 'b'] });
    expect(mocks[1]).toMatchObject({ source: 'PowerPrep', takeaways: 'Slow on geometry' });
    expect(latestScores(c, 'g')).toMatchObject({ Quant: { score: 164 }, Verbal: { score: 155 }, Total: { score: 320 } });
  });

  it('is an additive schema step', () => {
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(6);
    const plan = { id: 'p', test: 'GRE', targets: {} };
    const { collections } = migrate({ testPlan: { p: plan } }, 5);
    expect(collections.testPlan.p).toBe(plan);
  });
});

describe('exam tracker screen', () => {
  it('adds any exam with its own parts, logs a mock and archives it', () => {
    const { unmount } = at('/mind');
    fireEvent.click(screen.getByRole('button', { name: /Add exam/ }));
    fireEvent.change(screen.getByLabelText('Exam name'), { target: { value: 'MITx DEDP' } });
    const parts = screen.getByLabelText('Score parts');
    fireEvent.change(parts, { target: { value: 'Final, Midterm' } });
    fireEvent.keyDown(parts, { key: 'Enter' });
    fireEvent.change(screen.getByLabelText('Total target'), { target: { value: '85' } });
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add exam' }));
    const plan = live('testPlan').find((p) => p.test === 'MITx DEDP');
    expect(plan).toMatchObject({ status: 'active', scoreFields: ['Total', 'Final', 'Midterm'], targets: { Total: 85 } });

    const form = () => screen.getByRole('form', { name: 'Log a MITx DEDP mock' });
    const card = screen.getByRole('button', { name: /^MITx DEDP/ }).closest('section');
    fireEvent.click(within(card).getByRole('button', { name: /Log a mock/ }));
    fireEvent.change(within(form()).getByLabelText('Source'), { target: { value: 'Practice exam 1' } });
    fireEvent.change(within(form()).getByLabelText('Mock Total score'), { target: { value: '78.5' } });
    fireEvent.change(within(form()).getByLabelText('Takeaways'), { target: { value: 'Review unit 3' } });
    fireEvent.click(within(form()).getByRole('button', { name: 'Log mock' }));
    const mock = live('practiceScore').find((m) => m.testPlanId === plan.id);
    expect(mock).toMatchObject({ source: 'Practice exam 1', scores: { Total: 78.5 }, takeaways: 'Review unit 3' });

    fireEvent.click(screen.getByRole('button', { name: 'Archive MITx DEDP' }));
    expect(live('testPlan').find((p) => p.id === plan.id).status).toBe('archived');
    expect(screen.queryByRole('button', { name: 'Archive MITx DEDP' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Completed exams/i }));
    expect(screen.getByText('MITx DEDP')).toBeTruthy();
    unmount();
  });

  it('moves a finished IELTS into Completed exams with its final score, and out of Do First', () => {
    const ielts = live('testPlan').find((p) => p.test === 'IELTS');
    s().update('testPlan', ielts.id, { examDate: '2026-12-20' });
    expect(upcomingDeadlines(cols(), '2026-12-16').some((d) => d.id === `testPlan:${ielts.id}`)).toBe(true);
    s().add('testResult', { testPlanId: ielts.id, test: 'IELTS', date: '2026-11-20', scores: { Overall: 8, Listening: 8.5 } });
    expect(upcomingDeadlines(cols(), '2026-12-16').some((d) => d.id === `testPlan:${ielts.id}`)).toBe(false);
    const { archived } = examLists(cols(), TEST_SECTIONS);
    expect(archived.find((x) => x.plan.id === ielts.id)).toMatchObject({ score: 8, date: '2026-11-20' });

    const { unmount } = at('/mind');
    const fold = screen.getByRole('button', { name: /Completed exams/i });
    if (fold.getAttribute('aria-expanded') !== 'true') fireEvent.click(fold);
    const row = screen.getByText('IELTS').closest('li');
    expect(within(row).getByText('8.0')).toBeTruthy();
    fireEvent.click(within(row).getByRole('button', { name: 'Details' }));
    fireEvent.click(within(row).getByRole('button', { name: /Bring back/ }));
    expect(live('testPlan').find((p) => p.id === ielts.id).status).toBe('active');
    unmount();
  });
});

describe('backup covers everything', () => {
  it('exports every collection, including ones the schema does not know yet', () => {
    const rec = (c, id) => ({ id, collection: c, createdAt: 'x', updatedAt: '2026-12-16T00:00:00Z' });
    const all = Object.fromEntries([...COLLECTIONS, 'event', 'mentor'].map((c) => [c, { [`${c}1`]: rec(c, `${c}1`) }]));
    all.vault.vault1.ciphertext = 'scrambled'; // private items are only ever kept encrypted
    const file = buildExport(all);
    for (const c of [...COLLECTIONS, 'event', 'mentor', 'testPlan', 'practiceScore', 'testResult', 'vault', 'archiveEntry', 'reflection']) {
      expect(file.collections[c]?.length, c).toBe(1);
    }
    const back = parseBackup(JSON.stringify(file));
    expect(Object.keys(back.collections.mentor)).toEqual(['mentor1']);
  });
});
