import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { useStore } from '../../store/index.js';
import { useSettings } from '../../store/hooks.js';
import { useCollections, useToday } from '../../store/useDerived.js';
import { keyedId, newId } from '../../lib/ids.js';
import { makeRecord, patchRecord, nowIso } from '../../store/records.js';
import { downloadText } from '../../lib/download.js';
import { sheetRefresh, sheetExport } from '../../lib/sheetSync.js';
import { TIERS, tierLabel, planSettings, weekPlan, burnoutCheck, quietInMonth, quietText, quadrantFor } from '../../store/selectors/plan.js';
import { WEEKDAYS_SHORT } from '../../lib/days.js';
import { SectionTitle, Out, IconButton, chip } from './shared.jsx';
import { dayKey } from '../../lib/dates.js';

const s = () => useStore.getState();
const savePlan = (patch) => s().setSingleton('settings', { plan: { ...planSettings(settingsNow()), ...patch } });
const settingsNow = () => Object.values(s().collections.settings || {}).find((r) => !r.deletedAt) || {};

export function TierPill({ tier, resting }) {
  if (!tier) return null;
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs ${tier === 1 ? 'bg-accent text-accent-ink font-semibold' : 'bg-surface-2 text-muted'}`}>
      {tierLabel(tier)}
      {resting ? ' · resting' : ''}
    </span>
  );
}

/** Buttons that open her own Drive folder, doc and sheet (links she pasted in Plan settings). */
export function DriveLinks() {
  const { links } = planSettings(useSettings());
  const list = [
    ['Drive folder', links.folder],
    ['Plan doc', links.doc],
    ['Tracker sheet', links.sheet],
  ].filter(([, u]) => /^https:\/\//.test(u || ''));
  if (!list.length) return null;
  return (
    <div className="flex flex-wrap gap-x-4">
      {list.map(([label, u]) => (
        <Out key={label} href={u} className="text-sm">
          {label}
        </Out>
      ))}
    </div>
  );
}

/** Quiet periods in a month, as one soft line. */
export function QuietNote({ monthKey }) {
  const settings = useSettings();
  const list = useMemo(() => quietInMonth(monthKey, settings), [monthKey, settings]);
  if (!list.length) return null;
  return (
    <p className="flex items-start gap-2 text-sm text-muted">
      <Icon name="MoonStar" size={14} className="mt-0.5 shrink-0" />
      <span>
        {list.map(quietText).join(' · ')}. {list.some((q) => q.kind === 'gentle') ? 'A lighter load is planned while it lasts.' : 'Nothing is planned on those days.'}
      </span>
    </p>
  );
}

/** Her burnout rule, worked out from sleep and a weekly question. Never a warning, only an offer. */
export function BurnoutCard() {
  const collections = useCollections();
  const settings = useSettings();
  const today = useToday();
  const b = useMemo(() => burnoutCheck(collections, settings, today), [collections, settings, today]);
  const paused = planSettings(settings).pausedTiers;
  const answer = (readingsBehind) => s().upsertKeyed('planCheck', b.thisWeek, { weekStart: b.thisWeek, readingsBehind });
  return (
    <Card>
      <SectionTitle icon="Leaf" sub="Your rule: if two weeks in a row you sleep under 6 hours or fall behind on MSc readings, let the lowest active item rest.">
        Looking after the core
      </SectionTitle>
      {!b.askedThisWeek ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>This week, are you keeping up with your MSc readings?</span>
          <Button variant="soft" onClick={() => answer(false)}>
            Keeping up
          </Button>
          <Button variant="soft" onClick={() => answer(true)}>
            A bit behind
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted">
          Noted for this week.{' '}
          <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => s().remove('planCheck', keyedId(s().userId, 'planCheck', b.thisWeek), { silent: true })}>
            Change answer
          </button>
        </p>
      )}
      {b.sleepLastWeek != null && <p className="mt-2 text-sm text-muted">Sleep this past week: about {b.sleepLastWeek.toFixed(1)} hours a night.</p>}
      {b.tripped && (
        <div role="status" className="mt-3 rounded-2xl bg-surface-2 p-3 text-sm">
          <p>
            {b.shortSleep && b.behind ? 'Two weeks of short sleep and readings running behind.' : b.shortSleep ? 'Two weeks of short sleep.' : 'Two weeks of readings running behind.'} Your rule says to let something go so Tier 1 stays safe.
          </p>
          <Button className="mt-2" onClick={() => (savePlan({ pausedTiers: [...new Set([...paused, b.lowest])] }), toast({ message: `${tierLabel(b.lowest)} is resting. It will be here when you have room again.` }))}>
            Let {tierLabel(b.lowest)} rest for now
          </Button>
        </div>
      )}
      {paused.length > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          Resting: {paused.sort().map(tierLabel).join(', ')}.
          <Button variant="quiet" onClick={() => savePlan({ pausedTiers: paused.slice(0, -1) })}>
            Bring {tierLabel(Math.max(...paused))} back
          </Button>
        </p>
      )}
    </Card>
  );
}

/** Adds a plan step to Today's list for a chosen day. Tier 1 lands in the matrix's top half. */
export function sendToToday(item, date) {
  const t = s().add('task', { title: item.step.text, list: 'today', date, done: false, opportunityStepId: item.step.id, quadrant: quadrantFor(item.tier, item.step, date) });
  return t;
}

/** The next seven days of plan steps on her free daytime days, Tier 1 first. */
export function WeekPlanCard({ compact = false }) {
  const collections = useCollections();
  const settings = useSettings();
  const today = useToday();
  const plan = useMemo(() => weekPlan(collections, settings, today), [collections, settings, today]);
  const opps = collections.opportunity || {};
  const total = plan.days.reduce((n, d) => n + d.items.length, 0);
  if (compact && !total) return null;
  const days = compact ? plan.days.filter((d) => d.items.length).slice(0, 3) : plan.days;
  return (
    <Card>
      <SectionTitle
        icon="Route"
        sub={`Daytime steps around your evening classes. Tier 1 goes first; the rest fill what's left (${plan.capacity} this week${plan.gentle ? ', lighter for Ramadan' : ''}).`}
        action={
          compact ? (
            <Link to="/mind/opportunities" className="inline-flex min-h-11 items-center gap-1 text-sm underline underline-offset-4">
              Whole plan
            </Link>
          ) : null
        }
      >
        This week's plan
      </SectionTitle>
      {!total && <p className="text-sm text-muted">Nothing to fit in this week. Rest is part of the rhythm.</p>}
      <ol className="flex flex-col gap-3">
        {days.map((d) =>
          !d.items.length && (compact || !d.quiet) ? null : (
            <li key={d.date}>
              <p className="text-sm font-semibold">
                {d.label}
                {d.quiet && <span className="ml-2 font-normal text-muted">{d.quiet.name}</span>}
              </p>
              <ul className="mt-1 flex flex-col gap-1">
                {d.items.map((item) => (
                  <li key={item.step.id} className="flex items-center gap-2 rounded-xl bg-surface-2 px-2">
                    <input
                      type="checkbox"
                      aria-label={`Done: ${item.step.text}`}
                      className="h-5 w-5 shrink-0 accent-[var(--accent)]"
                      checked={false}
                      onChange={() => {
                        s().update('opportunityStep', item.step.id, { done: true, doneOn: today });
                        if (item.task) s().update('task', item.task.id, { done: true, doneAt: new Date().toISOString() });
                      }}
                    />
                    <span className="min-w-0 flex-1 py-2 text-sm">
                      {item.step.text}
                      <span className="block text-xs text-muted">
                        {tierLabel(item.tier)}
                        {opps[item.step.opportunityId] ? ` · ${opps[item.step.opportunityId].title}` : ''}
                        {item.step.nextAction ? ` · Next: ${item.step.nextAction}` : ''}
                      </span>
                    </span>
                    {item.task ? (
                      <span className="text-xs text-muted">On Today’s list</span>
                    ) : (
                      <IconButton icon="Plus" label={`Add to ${d.label === 'Today' ? 'today' : d.label}'s list: ${item.step.text}`} onClick={() => (sendToToday(item, d.date), toast({ message: `Added to your list for ${d.label === 'Today' ? 'today' : d.label}.` }))} />
                    )}
                  </li>
                ))}
              </ul>
            </li>
          )
        )}
      </ol>
      {!compact && plan.later.length > 0 && (
        <p className="mt-3 text-sm text-muted">
          {plan.later.length} more waiting for next week, so this one stays doable.
        </p>
      )}
    </Card>
  );
}

/** Links, free days, steps per week, tiers resting and her own quiet periods. */
export function PlanSettings({ onClose }) {
  const settings = useSettings();
  const p = planSettings(settings);
  const [links, setLinks] = useState(p.links);
  const [q, setQ] = useState({ name: '', from: '', to: '', kind: 'rest' });
  const toggleDay = (d) => savePlan({ focusDays: p.focusDays.includes(d) ? p.focusDays.filter((x) => x !== d) : [...p.focusDays, d].sort() });
  return (
    <Modal open onClose={onClose} title="Plan settings" variant="sheet" wide>
      <div className="flex flex-col gap-5 text-sm">
        <section className="flex flex-col gap-2">
          <h3 className="font-semibold">Your Drive Links</h3>
          <p className="text-muted">Paste the links to your folder, plan doc and tracker sheet. They're saved in your account only, never in the app's code.</p>
          {[
            ['folder', 'Drive folder'],
            ['doc', 'Plan doc'],
            ['sheet', 'Tracker sheet'],
          ].map(([k, label]) => (
            <label key={k} className="flex flex-col gap-1 font-semibold">
              {label}
              <input type="url" className={inputClass} placeholder="https://" value={links[k]} onChange={(e) => setLinks({ ...links, [k]: e.target.value.trim() })} />
            </label>
          ))}
          <Button variant="soft" className="self-start" onClick={() => (savePlan({ links }), toast({ message: 'Links saved.' }))}>
            Save links
          </Button>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="font-semibold">Free Daytime Days</h3>
          <p className="text-muted">Days with time for plan steps. Leave out your class and rest days.</p>
          <div role="group" aria-label="Free daytime days" className="flex flex-wrap gap-2">
            {WEEKDAYS_SHORT.map((w, d) => (
              <button key={w} type="button" aria-pressed={p.focusDays.includes(d)} className={chip(p.focusDays.includes(d))} onClick={() => toggleDay(d)}>
                {w}
              </button>
            ))}
          </div>
          <label className="flex max-w-xs flex-col gap-1 font-semibold">
            Plan steps in a week
            <input type="number" min={1} max={30} className={inputClass} value={p.perWeek} onChange={(e) => savePlan({ perWeek: Math.max(1, Math.min(30, Math.round(Number(e.target.value)) || 1)) })} />
          </label>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="font-semibold">Tiers Resting</h3>
          <p className="text-muted">A resting tier stays in your plan but isn't put into your weeks. Tier 1 never rests.</p>
          <div role="group" aria-label="Tiers resting" className="flex flex-wrap gap-2">
            {TIERS.filter((t) => t.value > 1).map((t) => {
              const on = p.pausedTiers.includes(t.value);
              return (
                <button key={t.value} type="button" aria-pressed={on} className={chip(on)} onClick={() => savePlan({ pausedTiers: on ? p.pausedTiers.filter((x) => x !== t.value) : [...p.pausedTiers, t.value] })}>
                  {t.label}
                </button>
              );
            })}
          </div>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="font-semibold">Quiet Periods</h3>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={p.calendarQuiet} onChange={(e) => savePlan({ calendarQuiet: e.target.checked })} />
            Keep Ramadan (lighter), both Eids, Ashura and Pohela Boishakh (rest days) clear. Hijri dates follow your ±1 day setting.
          </label>
          {p.quiet.length > 0 && (
            <ul className="flex flex-col gap-1">
              {p.quiet.map((x) => (
                <li key={x.id} className="flex items-center gap-2 rounded-xl bg-surface-2 px-3">
                  <span className="flex-1">
                    {quietText(x)} · {x.kind === 'gentle' ? 'lighter' : 'rest'}
                  </span>
                  <IconButton icon="X" label={`Remove ${x.name}`} onClick={() => savePlan({ quiet: p.quiet.filter((y) => y.id !== x.id) })} />
                </li>
              ))}
            </ul>
          )}
          <div className="grid gap-2 sm:grid-cols-4">
            <input aria-label="Name" className={inputClass} placeholder="e.g. Midterms" value={q.name} onChange={(e) => setQ({ ...q, name: e.target.value })} />
            <input aria-label="From" type="date" className={inputClass} value={q.from} onChange={(e) => setQ({ ...q, from: e.target.value })} />
            <input aria-label="To" type="date" className={inputClass} value={q.to} onChange={(e) => setQ({ ...q, to: e.target.value })} />
            <select aria-label="Kind" className={inputClass} value={q.kind} onChange={(e) => setQ({ ...q, kind: e.target.value })}>
              <option value="rest">Rest (nothing planned)</option>
              <option value="gentle">Lighter load</option>
            </select>
          </div>
          <Button
            variant="soft"
            className="self-start"
            onClick={() => {
              if (!q.from) return toast({ message: 'Pick the first day of this quiet stretch.' });
              const to = q.to && q.to >= q.from ? q.to : q.from;
              savePlan({ quiet: [...p.quiet, { ...q, to, id: newId(), name: q.name.trim() || 'A quiet stretch' }] });
              setQ({ name: '', from: '', to: '', kind: 'rest' });
            }}
          >
            Add quiet period
          </Button>
        </section>
      </div>
    </Modal>
  );
}

/** Reads the sheet's CSV download on this device. The sheet is the main copy. */
export function SheetRefresh({ onClose }) {
  const fileRef = useRef(null);
  const [res, setRes] = useState(null);
  const idFor = (c, key) => keyedId(s().userId, c, key);
  async function read(file) {
    setRes(sheetRefresh(s().collections, await file.text(), idFor));
  }
  function apply() {
    const now = nowIso();
    const cols = s().collections;
    const records = [
      ...res.add.map((x) => makeRecord(x.collection, { ...x.fields, importedAt: now }, { id: x.id, now })),
      ...res.update.map((x) => patchRecord(cols[x.collection][x.id], { ...x.fields, importedAt: now }, now)),
    ];
    if (records.length) s().commitMany(records);
    toast({ message: records.length ? `Refreshed from your sheet: ${res.add.length} new, ${res.update.length} updated.` : 'Everything already matches your sheet.' });
    onClose();
  }
  return (
    <Modal open onClose={onClose} title="Refresh from my sheet" variant="sheet">
      <div className="flex flex-col gap-3 text-sm">
        <ol className="list-decimal pl-5">
          <li>In Google Sheets, open your tracker.</li>
          <li>File → Download → Comma-separated values (.csv).</li>
          <li>Choose that file here.</li>
        </ol>
        <p className="text-muted">It is read on this device only. Rows you changed in the sheet update here; rows you didn't change leave your ticks alone; anything you removed here stays removed.</p>
        <input ref={fileRef} type="file" accept=".csv,text/csv" className="sr-only" aria-label="Sheet CSV" onChange={(e) => e.target.files?.[0] && read(e.target.files[0])} />
        <Button variant="soft" onClick={() => fileRef.current?.click()}>
          <Icon name="FileUp" size={16} /> Choose the CSV
        </Button>
        {res?.problem && <p role="status">{res.problem}</p>}
        {res && !res.problem && (
          <div role="status" className="rounded-2xl bg-surface-2 p-3">
            <p>
              {res.rows} rows read. {res.add.length} new, {res.update.length} changed, {res.same} already up to date.
              {res.removedHere ? ` ${res.removedHere} you removed here stay removed.` : ''}
              {res.onlyHere ? ` ${res.onlyHere} steps are only in Anchored; "Download for my sheet" gives them to you as rows.` : ''}
            </p>
            <p className="mt-1 text-xs text-muted">Columns used: {Object.entries(res.columns).map(([k, v]) => `${v} → ${k}`).join(', ')}</p>
            <Button className="mt-3" onClick={apply}>
              Update
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function downloadForSheet(collections) {
  downloadText(`anchored-plan-for-sheet-${dayKey()}.csv`, sheetExport(collections), 'text/csv');
}
