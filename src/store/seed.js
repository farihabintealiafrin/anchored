// Puts the template seeds in place (once per account, on any device).
import { useStore } from './index.js';
import { DAY_MODES } from '../data/seed/dayModes.js';
import { SEED_HABITS } from '../data/seed/habits.js';
import { CALM_QUOTES } from '../data/seed/quotes.js';
import { DUAS } from '../data/seed/duas.js';
import { DHIKR_PRESETS } from '../data/seed/dhikrPresets.js';
import { PREP_APPS, SEED_APPLICATIONS, MASTER_DOCS, SEED_PROGRAMMES, TEST_PLANS, READINESS, RESEARCH_SEEDS, COURSES, BOOKS } from '../data/seed/mind.js';
import { EXERCISES, WORKOUT_TEMPLATES, RECIPES, BUDGET_CATEGORIES } from '../data/seed/body.js';
import { TOP_STRENGTHS } from '../data/seed/heart.js';
import { DARE_IDEAS } from '../data/seed/courage.js';
import { NOTES_FROM_PAST_ME } from '../data/seed/notes.js';
import { ASMA_UL_HUSNA, SALAH_RECITATIONS } from '../data/seed/memorise.js';
import { TIDY_JOBS, MAKE_IDEAS } from '../data/seed/home.js';
import { EXAMPLE_GOALS, LEARN_LIST, IDENTITY_EXAMPLES } from '../data/seed/goals.js';

export function seedBasics() {
  const s = useStore.getState();
  s.seedOnce(
    'dayModeTemplate',
    DAY_MODES.map(({ blocks, ...m }) => m)
  );
  s.seedOnce(
    'timeBlock',
    DAY_MODES.flatMap((m) => m.blocks.map(([start, end, label], i) => ({ seedKey: `${m.key}-${i}`, modeKey: m.key, date: null, start, end, label, order: i })))
  );
  s.seedOnce('learnItem', LEARN_LIST);
  s.seedOnce('quote', CALM_QUOTES.map((q, i) => ({ ...q, order: i, favourite: false })));
  s.seedOnce('dua', DUAS.map((d, i) => ({ ...d, order: i, favourite: false })));
  s.seedOnce('noteFromPastMe', NOTES_FROM_PAST_ME);
  s.seedOnce('dhikrPreset', DHIKR_PRESETS);
  seedMind();
  s.seedOnce('dareIdea', DARE_IDEAS);
  seedBody();
  s.seedOnce('strength', TOP_STRENGTHS);
  s.seedOnce('memoryItem', [...ASMA_UL_HUSNA, ...SALAH_RECITATIONS]);
  s.seedOnce('tidyJob', TIDY_JOBS);
  s.seedOnce('makeProject', MAKE_IDEAS);
}

/** Body, Home & Money templates: exercises, workout splits, recipes and budget categories. */
export function seedBody() {
  const s = useStore.getState();
  s.seedOnce('exerciseTemplate', EXERCISES);
  s.seedOnce(
    'workoutTemplate',
    WORKOUT_TEMPLATES.map(({ items, ...t }) => ({ ...t, items: items.map(({ exerciseSeed, ...i }) => ({ ...i, exerciseId: s.seedIdFor('exerciseTemplate', exerciseSeed) })) }))
  );
  s.seedOnce('meal', RECIPES);
  s.fillSeeded('meal', RECIPES, ['instructions', 'category', 'tags']);
  s.seedOnce('budgetCategory', BUDGET_CATEGORIES);
}

/** Mind & Learning templates: placeholders only, nothing invented. */
export function seedMind() {
  const s = useStore.getState();
  s.seedOnce('prepApp', PREP_APPS);
  s.seedOnce('programme', SEED_PROGRAMMES);
  s.seedOnce(
    'application',
    SEED_APPLICATIONS.map(({ programmeSeed, ...a }) => ({ ...a, programmeId: programmeSeed ? s.seedIdFor('programme', programmeSeed) : null }))
  );
  // Researched deadlines and links reach the cards she already had, only where those are still empty.
  s.fillSeeded('application', SEED_APPLICATIONS, ['intake', 'deadline', 'links', 'checkedOn']);
  // The first four cards started with a generic note; swap it for what we found, unless she changed it.
  for (const a of SEED_APPLICATIONS) {
    const cur = useStore.getState().collections.application?.[s.seedIdFor('application', a.seedKey)];
    if (cur && !cur.deletedAt && cur.notes === 'Verify details on the official page.') s.update('application', cur.id, { notes: a.notes });
  }
  s.seedOnce('masterDoc', MASTER_DOCS);
  s.seedOnce('testPlan', TEST_PLANS);
  s.seedOnce('readinessItem', READINESS);
  s.seedOnce('researchNote', RESEARCH_SEEDS);
  s.seedOnce('course', COURSES);
  s.seedOnce('book', BOOKS);
}

/** Called from the welcome flow with the habits she picked. */
export function seedChosen(habitSeedKeys) {
  const s = useStore.getState();
  const year = new Date().getFullYear();
  s.seedOnce(
    'habit',
    SEED_HABITS.filter((h) => habitSeedKeys.includes(h.seedKey)).map((h, i) => ({ frequency: { type: 'daily' }, order: i, archived: false, ...h }))
  );
  s.seedOnce('goal', EXAMPLE_GOALS.map((g) => ({ ...g, year, progressMode: 'manual', manualProgress: 0 })));
  s.seedOnce(
    'identityStatement',
    IDENTITY_EXAMPLES.map(({ habitSeedKeys: keys, ...i }) => ({
      ...i,
      habitIds: keys.filter((k) => habitSeedKeys.includes(k)).map((k) => s.seedIdFor('habit', k)),
    }))
  );
}
