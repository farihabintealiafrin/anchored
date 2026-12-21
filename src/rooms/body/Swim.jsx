import { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { SWIM_FOCUS, swimSessions, swimTrend } from '../../store/selectors/body.js';
import { useMind, SectionTitle, IconButton, EditSheet } from '../mind/shared.jsx';
import { TOOLTIP } from './shared.jsx';

const fields = [
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'minutes', label: 'Minutes in the pool', type: 'number' },
  { key: 'laps', label: 'Laps', type: 'number' },
  { key: 'poolLength', label: 'Pool length (m)', type: 'number', hint: 'Remembered from your last swim.' },
  { key: 'focus', label: 'Technique focus', type: 'tagInput', suggestions: SWIM_FOCUS },
  { key: 'notes', label: 'Notes (optional)', type: 'textarea', rows: 2 },
];

const nOrBlank = (v) => (v === '' || v == null ? '' : Number(v));
const when = (d) => (d ? format(parseISO(d), 'd MMM') : '');

/** A no-bloat swim log: minutes, laps, what you worked on, and a gentle trend line. */
export default function Swim() {
  const { collections, today } = useMind();
  const sessions = useMemo(() => swimSessions(collections), [collections]);
  const trend = useMemo(() => swimTrend(collections).map((r) => ({ ...r, label: when(r.date) })), [collections]);
  const [editing, setEditing] = useState(null);
  const last = sessions[0];
  return (
    <Card>
      <SectionTitle
        icon="Waves"
        sub="Minutes, laps and what you worked on. Nothing more."
        action={
          <Button variant="soft" onClick={() => setEditing({ new: true, date: today, minutes: '', laps: '', poolLength: last?.poolLength ?? '', focus: [], notes: '' })}>
            <Icon name="Plus" size={16} /> Log a swim
          </Button>
        }
      >
        Swim
      </SectionTitle>
      {trend.length > 1 && (
        <div className="mb-3 h-52 w-full">
          <ResponsiveContainer>
            <LineChart data={trend} margin={{ left: -16, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} tickLine={false} />
              <YAxis yAxisId="l" stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
              <YAxis yAxisId="m" orientation="right" hide />
              <Tooltip contentStyle={TOOLTIP} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text)' }} />
              <Line yAxisId="l" type="monotone" dataKey="laps" name="Laps" stroke="var(--accent)" strokeWidth={2} dot={{ r: 4 }} connectNulls />
              <Line yAxisId="m" type="monotone" dataKey="minutes" name="Minutes" stroke="var(--muted)" strokeDasharray="5 4" strokeWidth={2} dot={{ r: 3 }} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      {trend.length === 1 && <p className="mb-2 text-sm text-muted">One swim logged. The line starts with the next one.</p>}
      {sessions.length ? (
        <ul className="flex flex-col gap-1 text-sm">
          {sessions.slice(0, 10).map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-2">
              <span className="w-20 text-muted">{when(s.date)}</span>
              <span className="min-w-0 flex-1">
                {[s.laps ? `${s.laps} laps` : '', s.distance ? `${s.distance} m` : '', s.minutes ? `${s.minutes} min` : ''].filter(Boolean).join(' · ') || 'Swim'}
                {s.focus?.length > 0 && <span className="text-muted"> · {s.focus.join(', ')}</span>}
              </span>
              <IconButton icon="Pencil" label={`Edit swim on ${when(s.date)}`} onClick={() => setEditing({ ...s, focus: s.focus || [], minutes: s.minutes ?? '', laps: s.laps ?? '', poolLength: s.poolLength ?? '' })} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Nothing here yet. Even ten easy minutes in the water count.</p>
      )}
      <EditSheet
        collection="swimSession"
        editing={editing}
        onClose={() => setEditing(null)}
        fields={fields}
        title={editing?.new ? 'Log a swim' : 'Edit swim'}
        toRecord={({ distance: _d, ...d }) => ({ ...d, minutes: nOrBlank(d.minutes), laps: nOrBlank(d.laps), poolLength: nOrBlank(d.poolLength), focus: d.focus || [] })}
        removeLabel="Swim removed"
      />
    </Card>
  );
}
