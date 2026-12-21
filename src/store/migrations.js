// Schema migrations. Every change to the shape of a record ships a step here,
// so her data is upgraded and never wiped.
//
// How to add one:
//   1. Bump SCHEMA_VERSION in schema.js (e.g. 1 → 2).
//   2. Add MIGRATIONS[2] = (collections) => newCollections.
//   3. Only add or reshape fields. Never delete her data.
//   4. Add a test in src/test/migrations.test.js.
import { SCHEMA_VERSION, COLLECTIONS } from './schema.js';
import { RECIPES } from '../data/seed/body.js';

export const MIGRATIONS = {
  // Version 1: the first shape. Makes sure every collection exists.
  1: (collections) => {
    const out = { ...collections };
    for (const c of COLLECTIONS) if (!out[c]) out[c] = {};
    return out;
  },
  // Version 2 (December 2026): additive only.
  // - New collections `testResult` (real exam scores) and `masterDoc` (document checklist).
  // - Recipes gain `category`, `tags` and `instructions`; seeded recipes get them filled in
  //   only where they are still empty, so her own edits are never overwritten.
  // - Optional new fields elsewhere need no rewrite: application.intake, book.priority,
  //   book.cover.data, testPlan.targets[section] as { min, max }, letter.toSelf/source/writtenOn,
  //   archiveEntry.images and private entries' images (inside the encryption).
  2: (collections) => {
    const out = { ...collections };
    for (const c of COLLECTIONS) if (!out[c]) out[c] = {};
    out.meal = Object.fromEntries(Object.entries(out.meal || {}).map(([id, r]) => [id, fillRecipe(r)]));
    return out;
  },
  // Version 3 (December 2026): additive only.
  // - New collections: memoryItem, hifzPiece, tidyJob, makeProject.
  // - Courses gain optional `tags` (a list) and `notes`; a course without them reads as none,
  //   so no record is rewritten.
  // - Imported writing can carry `dateGuessed: true` (archiveEntry, letter, and inside private
  //   entries); records without it are treated as having a known date, so nothing is rewritten.
  3: (collections) => {
    const out = { ...collections };
    for (const c of COLLECTIONS) if (!out[c]) out[c] = {};
    return out;
  },
  // Version 4 (December 2026): additive only.
  // - Formatted writing: letter, reflection, archiveEntry (and private entries, inside the
  //   encryption) can carry `rich`, a cleaned piece of HTML with her bold, lists, fonts and sizes.
  //   `body` always keeps the plain words, so a record without `rich` simply reads as plain text
  //   and nothing is rewritten. Letter history snapshots can carry `rich` too.
  // - Reflections may hold free `tags` she types (not only the suggested ones); unchanged shape.
  4: (collections) => {
    const out = { ...collections };
    for (const c of COLLECTIONS) if (!out[c]) out[c] = {};
    return out;
  },
  // Version 5 (December 2026): additive only.
  // - New collections `opportunity` (programmes, jobs, venues, fellowships, funding she might go
  //   for) and `opportunityStep` (dated or monthly to-dos, optionally linked to one opportunity).
  // - `planCheck`: one small record per week (her answer to "keeping up with MSc readings?").
  // - Opportunities and steps may carry an optional `tier` (1–4); none means Tier 2. Tasks sent
  //   from a plan step carry `opportunityStepId`. Settings gain `plan` (filled from defaults).
  //   Nothing existing is reshaped or rewritten.
  5: (collections) => {
    const out = { ...collections };
    for (const c of COLLECTIONS) if (!out[c]) out[c] = {};
    return out;
  },
  // Version 6 (December 2026): self-serve exams, additive only.
  // - testPlan gains optional `scoreFields` (her own score parts), `status` ('active' |
  //   'archived') and `finalScore`. A plan without `scoreFields` uses the built-in parts for
  //   IELTS/GRE; a plan without `status` counts as finished once it has a real result
  //   (`examStatus`), so nothing is rewritten.
  // - practiceScore can be a whole mock: `{ date, source, scores: { part: n }, takeaways }`.
  //   Older one-part rows (`section`, `score`) are read as part of that day's mock (`examMocks`).
  6: (collections) => {
    const out = { ...collections };
    for (const c of COLLECTIONS) if (!out[c]) out[c] = {};
    return out;
  },  // Version 7 (December 2026): additive only. Applications become the Fall 2028 tracker.
  // - Optional new fields on `application`: institution, country, funding, greRequired and
  //   ieltsRequired ('Yes' | 'No' | 'Not sure yet'), lorCount, portalUrl. Missing reads as empty.
  // - New stage 'Shortlisted' (between Researching and Preparing documents), new kind 'school'
  //   (summer school), and 'Fee waiver' on each card's checklist. Existing stages, kinds and
  //   ticks keep their values, so nothing is rewritten.
  7: (collections) => {
    const out = { ...collections };
    for (const c of COLLECTIONS) if (!out[c]) out[c] = {};
    return out;
  },
  // Version 8 (December 2026): headings read in Title Case. The seeded prep launcher
  // "GRE Prep app" becomes "GRE Prep App", but only if it still has the exact seeded name;
  // a name she typed herself is never touched. Nothing else changes.
  8: (collections) => {
    const out = { ...collections };
    for (const c of COLLECTIONS) if (!out[c]) out[c] = {};
    const apps = out.prepApp || {};
    let changed = false;
    const next = {};
    for (const [id, r] of Object.entries(apps)) {
      if (r && r.seedKey === 'gre' && r.name === 'GRE Prep app') {
        next[id] = { ...r, name: 'GRE Prep App' };
        changed = true;
      } else next[id] = r;
    }
    if (changed) out.prepApp = next;
    return out;
  },
  // Version 9 (December 2026): additive only. New collections researchProject, swimSession and
  // umbrellaCheck; optional new fields read with safe defaults: application.archived / .outcome,
  // dayLog.lowBattery, weeklyReview.finished / .stuck, monthlyReflection.goals, dare.applicationId,
  // groceryItem.qty / .unit / .mealId, researchNote.tags, reflection kind 'checkin' with .reaction,
  // .processLater on reflections and archive entries, and images on well-being entries.
  // Existing records are untouched.
  9: (collections) => {
    const out = { ...collections };
    for (const c of COLLECTIONS) if (!out[c]) out[c] = {};
    return out;
  },
};

const RECIPE_FILL = Object.fromEntries(RECIPES.map((r) => [r.seedKey, r]));

/** Adds the seed's category, tags and steps to a seeded recipe where they are missing. */
export function fillRecipe(r) {
  const seed = r?.seeded && RECIPE_FILL[r.seedKey];
  if (!seed) return r;
  const patch = {};
  if (!r.instructions) patch.instructions = seed.instructions;
  if (!r.category) patch.category = seed.category;
  if (!r.tags) patch.tags = seed.tags;
  return Object.keys(patch).length ? { ...r, ...patch } : r;
}

/**
 * Upgrades data from `fromVersion` to the current SCHEMA_VERSION, one step at a time.
 * Data from a newer version of the app is left untouched (never downgraded).
 */
export function migrate(collections, fromVersion = 0, toVersion = SCHEMA_VERSION) {
  if (fromVersion > toVersion) {
    return { collections, version: fromVersion, newer: true };
  }
  let data = collections || {};
  for (let v = fromVersion + 1; v <= toVersion; v++) {
    const step = MIGRATIONS[v];
    if (!step) throw new Error(`Missing migration for version ${v}`);
    data = step(data);
  }
  return { collections: data, version: toVersion, newer: false };
}
