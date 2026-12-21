// Planning ahead: tomorrow's Top 3 (nightly), next week's Top 3 (weekend) and next month's goals
// (two days before the month ends). Each plan lives in one record she already has:
//   tomorrow → dayLog.top3 of tomorrow (the same Top 3 Today shows that morning)
//   next week → weeklyReview.nextTop3 of this week (Today shows it next week as "This week")
//   next month → monthlyReflection.goals of next month (Home and Reviews show it that month)
// The reminders are worked out from settings each day, never stored, so they can't double up.
import { isLive } from '../records.js';
import { dayKey } from '../../lib/dates.js';
import { shiftKey, weekStartKey, fromKey } from '../../lib/days.js';

const live = (byId) => Object.values(byId || {}).filter(isLive);
const filled = (list) => (list || []).map((x) => String(x || '').trim()).filter(Boolean);

export const PLAN_DEFAULTS = { planDay: true, planDayTime: '21:00', planWeek: true, planWeekDay: 6, planWeekTime: '20:00', planMonth: true, planMonthTime: '20:00', planFrom: '2027-01-01' };

const monthKeyOf = (k) => k.slice(0, 7);
export function nextMonthKey(month) {
  const [y, m] = month.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
}
/** The last day of a month, as a date key. */
export function monthEnd(month) {
  return shiftKey(`${nextMonthKey(month)}-01`, -1);
}
/** Two days before the month ends: when the month plan reminder rings and its card appears. */
export const monthPlanDay = (month) => shiftKey(monthEnd(month), -2);
/** True from the month-plan day to the month's last day. */
export function isMonthPlanWindow(today) {
  return today >= monthPlanDay(monthKeyOf(today));
}

function at(date, hhmm) {
  const [h, m] = String(hhmm || '20:00').split(':').map(Number);
  const d = new Date(date);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

/** The planning nudges that ring on `date`, if she has them on and the start date has come. */
export function planningRemindersOn(settings, date = new Date()) {
  const o = { ...PLAN_DEFAULTS, ...(settings?.reminders || {}) };
  const day = dayKey(date);
  if (o.planFrom && day < o.planFrom) return [];
  const out = [];
  if (o.planDay) out.push({ key: `plan:day:${day}`, at: at(date, o.planDayTime), title: "Plan tomorrow's Top 3", body: "Three things. If only these happen, tomorrow is enough.", route: '/today', kind: 'plan' });
  if (o.planWeek && fromKey(day).getDay() === Number(o.planWeekDay)) out.push({ key: `plan:week:${day}`, at: at(date, o.planWeekTime), title: 'Plan the week ahead', body: 'The 2-minute weekly reset: what you finished, what felt stuck, and next week\'s Top 3.', route: '/', kind: 'plan' });
  if (o.planMonth && day === monthPlanDay(monthKeyOf(day))) out.push({ key: `plan:month:${day}`, at: at(date, o.planMonthTime), title: "Next month's main goals", body: 'The month ends in two days. What matters most next month?', route: '/', kind: 'plan' });
  return out;
}

/** This week's Top 3: what she set at last week's reset. */
export function weekFocus(collections, today) {
  const last = shiftKey(weekStartKey(today), -7);
  return filled(live(collections.weeklyReview).find((r) => r.weekStart === last)?.nextTop3);
}

/** A month's main goals (set near the end of the month before). */
export function monthGoals(collections, month) {
  return filled(live(collections.monthlyReflection).find((r) => r.month === month)?.goals);
}

/** Tomorrow's Top 3 as she has written it so far. */
export function tomorrowTop3(collections, today) {
  const t = shiftKey(today, 1);
  return live(collections.dayLog).find((d) => d.date === t)?.top3 || ['', '', ''];
}
