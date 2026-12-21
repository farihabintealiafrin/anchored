// The shape of Anchored's data. Bump SCHEMA_VERSION and add a migration in
// migrations.js whenever a record's shape changes. Never remove a collection.
export const SCHEMA_VERSION = 9;

export const COLLECTIONS = [
  // Shared
  'settings', 'dayLog', 'quote', 'noteFromPastMe',
  // Today
  'dayModeTemplate', 'timeBlock', 'task', 'bundlePair', 'focusSession',
  // Goals, habits & reviews
  'goal', 'milestone', 'goalChangeLog', 'takeaway', 'learnItem', 'identityStatement',
  'habit', 'habitEntry', 'weeklyReview', 'monthlyReflection',
  // Faith
  'quranLog', 'quranBookmark', 'prayerLog', 'dua', 'dhikrPreset', 'dhikrCount', 'fastLog',
  'islamicReflection',
  // Mind & learning
  'prepApp', 'application', 'testPlan', 'practiceScore', 'programme', 'compassState',
  'readinessItem', 'researchNote', 'document', 'lorRequest', 'course', 'module',
  'studySession', 'debate', 'book', 'shelf', 'bookQuote', 'readingSession',
  // Added in version 2: real exam results and the master document checklist.
  'testResult', 'masterDoc',
  // Added in version 3: Faith memorisation (99 Names, prayer recitations, Quran pieces) and
  // Home (decluttering & life-admin jobs, things to make).
  'memoryItem', 'hifzPiece', 'tidyJob', 'makeProject',
  // Also new (no shape change, created empty on load): saved news stories and her reminders.
  'newsSaved', 'reminder',
  // Also new (no shape change): mentors, professors and supervisors, and the dated notes of
  // each conversation with them (Mind → Mentors).
  'mentor', 'mentorNote',
  // Added in version 5: the Opportunities tab (her year plan: opportunities and dated steps).
  'opportunity', 'opportunityStep', 'planCheck',
  // Calendar & meetings (new collection, created empty on load; no shape change elsewhere).
  'event',
  // Added in version 9: active research projects (Mind → Research) and swim sessions (Body → Movement).
  'researchProject', 'swimSession', 'umbrellaCheck',
  // Courage & clarity
  'dare', 'dareIdea', 'value', 'decision', 'lifeDirection',
  // Body, home & money
  'bodyLog', 'cycle', 'measurement', 'exerciseTemplate', 'workoutTemplate', 'workout',
  'meal', 'mealPlanWeek', 'groceryItem', 'pantryItem', 'budgetCategory', 'budgetMonth',
  'transaction', 'savingsGoal',
  // Heart
  'person', 'letter', 'appreciationPost', 'wellbeingEntry', 'strength', 'strengthCheck',
  'connectionNudge', 'reflection', 'archiveEntry',
  // Private Journal (encrypted on the device; arrives in Phase 8)
  'vault', 'vaultMeta',
];

// Collections with exactly one record per account.
export const SINGLETONS = ['settings', 'quranBookmark', 'compassState', 'vaultMeta'];

// Collections with one record per key (e.g. one dayLog per date, one check-in per habit per day).
// The key makes the record's id the same on every device, so two devices never make duplicates.
export const KEYED = {
  dayLog: (r) => r.date,
  habitEntry: (r) => r.habitId && r.date && `${r.habitId}:${r.date}`,
  fastLog: (r) => r.date,
  prayerLog: (r) => r.date && r.prayer && `${r.date}:${r.prayer}`,
  dhikrCount: (r) => r.date && r.presetId && `${r.date}:${r.presetId}`,
  weeklyReview: (r) => r.weekStart,
  planCheck: (r) => r.weekStart,
  monthlyReflection: (r) => r.month,
  bodyLog: (r) => r.date,
  mealPlanWeek: (r) => r.weekStart,
  budgetMonth: (r) => r.month,
};

// Collections whose rows are always encrypted before leaving the device.
export const ENCRYPTED_COLLECTIONS = ['vault'];

// Human labels for backup, CSV export and "Recently removed".
export const COLLECTION_LABELS = {
  task: 'Tasks', dare: 'Dares', wellbeingEntry: 'Well-being entries', bookQuote: 'Book quotes',
  transaction: 'Transactions', quote: 'Calm quotes', noteFromPastMe: 'Notes from past me',
  settings: 'Settings', dayLog: 'Day logs', habit: 'Habits', habitEntry: 'Habit check-ins',
  goal: 'Goals', letter: 'Letters', quranLog: 'Quran log', prayerLog: 'Prayer check-ins', dua: "Du'as & dhikr",
  dhikrPreset: 'Dhikr presets', dhikrCount: 'Dhikr counts', fastLog: 'Fasts', islamicReflection: 'Islamic reflections', archiveEntry: 'Journal archive', testResult: 'Test results', masterDoc: 'Application documents', newsSaved: 'Saved news stories', reminder: 'Reminders', event: 'Calendar events', memoryItem: 'Memorisation (Names & prayer)', hifzPiece: 'Quran memorisation', tidyJob: 'Declutter & admin jobs', makeProject: 'Things to make', opportunity: 'Opportunities', opportunityStep: 'Opportunity steps', planCheck: 'Weekly plan check-ins', mentor: 'Mentors & referees', mentorNote: 'Mentor conversation notes', researchNote: 'Research ideas & paper bank', researchProject: 'Research projects', swimSession: 'Swim sessions', umbrellaCheck: 'Umbrella checks', vault: 'Private Journal (encrypted)',
};

export function labelFor(collection) {
  return COLLECTION_LABELS[collection] || collection.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
}

export function emptyCollections() {
  return Object.fromEntries(COLLECTIONS.map((c) => [c, {}]));
}
