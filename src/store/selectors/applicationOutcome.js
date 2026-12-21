// An application's outcome, its archive drawer, and the bridge to Dare & Do.
// One home for each thing: when a card came from an opportunity in her plan, the outcome lives on
// that opportunity (its status: Accepted / Not this time). Otherwise it lives on the card itself.
import { isLive } from '../records.js';
import { cardFor, OUTCOMES } from './opportunities.js';

export const APP_OUTCOMES = ['Accepted', 'Not this time'];

const live = (byId) => Object.values(byId || {}).filter(isLive);

/** The plan opportunity whose card this is, if any. */
export function opportunityOf(collections, app) {
  if (!app) return null;
  return live(collections.opportunity).find((o) => cardFor(collections, o)?.id === app.id) || null;
}

/** 'Accepted' | 'Not this time' | '' (still waiting). */
export function appOutcome(collections, app) {
  const opp = opportunityOf(collections, app);
  if (opp) return APP_OUTCOMES.includes(opp.status) ? opp.status : '';
  return APP_OUTCOMES.includes(app?.outcome) ? app.outcome : '';
}

/** The record and patch that set the outcome in its one home. */
export function outcomePatch(collections, app, outcome) {
  const value = APP_OUTCOMES.includes(outcome) ? outcome : '';
  const opp = opportunityOf(collections, app);
  if (opp) {
    // Clearing an outcome hands the status back to the card's stage (withCard works it out).
    const keep = OUTCOMES.includes(opp.status) ? '' : opp.status || '';
    return { collection: 'opportunity', id: opp.id, patch: { status: value || keep } };
  }
  return { collection: 'application', id: app.id, patch: { outcome: value } };
}

/** The Dare & Do entry already logged for this application, if any. */
export function rejectionDareFor(collections, app) {
  return live(collections.dare).find((d) => d.applicationId === app?.id) || null;
}

/** A pre-filled 1000 Rejections Diary entry for an application that came back as a no. */
export function rejectionDare(app, today) {
  const name = app.name || 'an application';
  return {
    date: today,
    text: `I will try applying to ${name}${app.institution ? ` (${app.institution})` : ''} regardless of the outcome.`,
    outcome: 'rejected',
    fearBefore: '',
    fearAfter: '',
    happened: 'I sent it, and heard back: not this time.',
    learned: '',
    survived: '',
    applicationId: app.id,
  };
}

/** Archived cards, newest deadline first: the folded "Completed" drawer. */
export function archivedApplications(collections) {
  return live(collections.application)
    .filter((a) => a.archived)
    .sort((a, b) => String(b.deadline || '').localeCompare(String(a.deadline || '')));
}
