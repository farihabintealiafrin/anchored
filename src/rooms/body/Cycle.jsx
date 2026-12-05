import { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { setDay } from '../../store/useDerived.js';
import { daysBetween } from '../../lib/days.js';
import { cycleStats, phaseOn, patternsByPhase, PHASES } from '../../store/selectors/body.js';
import { useMind, SectionTitle, IconButton, EditSheet } from '../mind/shared.jsx';
import { TOOLTIP } from './shared.jsx';

const fields = [
  { key: 'start', label: 'Period started', type: 'date' },
  { key: 'end', label: 'Period ended', type: 'date', hint: 'Leave empty while it is still going.' },
  { key: 'notes', label: 'Notes', type: 'textarea', rows: 2 },
];
const fmt = (d) => (d ? format(parseISO(d), 'd MMM yyyy') : '');

export default function Cycle() {
  const { collections, today } = useMind();
  const stats = useMemo(() => cycleStats(collections), [collections]);
  const patterns = useMemo(() => patternsByPhase(collections, stats), [collections, stats]);
  const [editing, setEditing] = useState(null);
  const phase = phaseOn(today, stats);
  const last = stats.last;
  const ongoing = last && !last.end && daysBetween(last.start, today) < 10;
  const dayOf = last ? daysBetween(last.start, today) + 1 : null;
  const mode = Object.values(collections.dayLog || {}).find((d) => d.date === today && !d.deletedAt)?.mode;
  const s = useStore.getState;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card>
        <SectionTitle icon="CalendarHeart" sub="Phases are estimates from your own dates. They get kinder and more accurate with each cycle.">
          Cycle
        </SectionTitle>
        {last ? (
          <div className="mb-3 flex flex-col gap-1">
            {phase && (
              <p className="font-heading text-3xl">
                {phase} <span className="text-lg text-muted">· day {dayOf}</span>
              </p>
            )}
            {phase && <p className="text-sm">{PHASES.find((p) => p.key === phase).note}</p>}
            <p className="text-sm text-muted">
              Next period estimated around <strong className="text-ink">{fmt(stats.nextStart)}</strong>. Average cycle {stats.avgLength} days, period {stats.avgPeriod} days
              {stats.estimated ? ' (a gentle guess until there are a few cycles)' : ''}.
            </p>
          </div>
        ) : (
          <p className="mb-3 text-sm text-muted">Nothing here yet. Log the day your next period starts, and the phases will appear.</p>
        )}
        <div className="flex flex-wrap gap-2">
          {ongoing ? (
            <Button onClick={() => s().update('cycle', last.id, { end: today })}>
              <Icon name="Check" size={16} /> My period ended today
            </Button>
          ) : (
            <Button onClick={() => s().add('cycle', { start: today, end: '' })}>
              <Icon name="Droplets" size={16} /> My period started today
            </Button>
          )}
          <Button variant="soft" onClick={() => setEditing({ new: true, start: today, end: '', notes: '' })}>
            <Icon name="Plus" size={16} /> Add a past period
          </Button>
          {phase === 'Menstrual' && mode !== 'periodLowEnergy' && (
            <Button variant="ghost" onClick={() => setDay(today, { mode: 'periodLowEnergy' })}>
              Switch Today to Period / Low-Energy mode
            </Button>
          )}
        </div>
      </Card>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle icon="TrendingUp" sub="Days from one period start to the next.">
            Cycle-length history
          </SectionTitle>
          {stats.lengths.length ? (
            <div className="h-52 w-full">
              <ResponsiveContainer>
                <BarChart data={stats.lengths} margin={{ left: -20, right: 8, top: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} tickLine={false} />
                  <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} domain={[0, 'dataMax + 4']} />
                  <Tooltip cursor={{ fill: 'var(--surface-2)' }} contentStyle={TOOLTIP} formatter={(v) => [`${v} days`, 'Cycle']} />
                  <Bar dataKey="length" fill="var(--accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-muted">After two period starts, the lengths show here.</p>
          )}
          {stats.cycles.length > 0 && (
            <ul className="mt-3 flex flex-col gap-1 text-sm">
              {[...stats.cycles].reverse().slice(0, 8).map((c) => (
                <li key={c.id} className="flex items-center gap-2">
                  <span className="flex-1">
                    {fmt(c.start)}
                    {c.end ? ` to ${fmt(c.end)}` : ' · still going'}
                  </span>
                  <IconButton icon="Pencil" label={`Edit period from ${fmt(c.start)}`} onClick={() => setEditing(c)} />
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <SectionTitle icon="Sparkles" sub="Skin, energy and what you noticed, by phase.">
            Patterns
          </SectionTitle>
          {patterns.ready ? (
            <ul className="flex flex-col gap-2">
              {patterns.rows.map((r) => (
                <li key={r.phase} className="rounded-2xl bg-surface-2 p-3 text-sm">
                  <p className="font-semibold">{r.phase}</p>
                  <p className="text-muted">
                    Skin {r.skin ?? '—'} / 5 · Energy {r.energy ?? '—'} / 5{r.top.length ? ` · often: ${r.top.join(', ').toLowerCase()}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">
              After about 8 skin scores alongside your cycle dates, a gentle pattern view appears here ({patterns.skinDays} so far). No pressure; it fills itself as you log.
            </p>
          )}
        </Card>
      </div>
      <EditSheet collection="cycle" editing={editing} onClose={() => setEditing(null)} fields={fields} title={editing?.new ? 'Add a past period' : 'Edit period'} removeLabel="Period removed" />
    </div>
  );
}
