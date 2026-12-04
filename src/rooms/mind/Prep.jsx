import { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { TEST_SECTIONS } from '../../data/seed/mind.js';
import { scoreTrend, latestScores } from '../../store/selectors/mind.js';
import { useMind, useLive, SectionTitle, Out, Countdown, IconButton, EditSheet } from './shared.jsx';

const APP_STATUSES = ['In use', 'Setting up', 'Paused', 'Done'];
const launcherFields = [
  { key: 'name', label: 'Name' },
  { key: 'url', label: 'Link', type: 'url', placeholder: 'https://' },
  { key: 'status', label: 'Status', type: 'select', options: APP_STATUSES },
  { key: 'nextDeadline', label: 'Next deadline', type: 'date' },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];

function Launchers() {
  const { collections, today } = useMind();
  const apps = useLive(collections, 'prepApp');
  const [editing, setEditing] = useState(null);
  return (
    <Card>
      <SectionTitle
        icon="Zap"
        sub="Your study tools, one tap away. Links open in a new tab."
        action={
          <Button variant="soft" onClick={() => setEditing({ new: true, name: '', url: '', status: 'In use', nextDeadline: '', notes: '', order: Date.now() })}>
            <Icon name="Plus" size={16} /> Add
          </Button>
        }
      >
        Prep & launchers
      </SectionTitle>
      {!apps.length && <p className="text-sm text-muted">Nothing here yet. Want to add one tool you use?</p>}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {apps.map((a) => (
          <li key={a.id} className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-4">
            <div className="flex items-start gap-2">
              <p className="min-w-0 flex-1 font-heading text-xl">{a.name || 'Untitled'}</p>
              <IconButton icon="Pencil" label={`Edit ${a.name}`} onClick={() => setEditing(a)} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold">{a.status || 'In use'}</span>
              {a.nextDeadline && <Countdown date={a.nextDeadline} today={today} />}
            </div>
            {a.notes && <p className="text-sm text-muted">{a.notes}</p>}
            {a.url ? (
              <Out href={a.url}>Open</Out>
            ) : (
              <button type="button" className="w-fit text-sm text-muted underline underline-offset-4" onClick={() => setEditing(a)}>
                Add the link
              </button>
            )}
          </li>
        ))}
      </ul>
      <EditSheet collection="prepApp" editing={editing} onClose={() => setEditing(null)} fields={launcherFields} title={editing?.new ? 'Add a launcher' : 'Edit launcher'} removeLabel="Launcher removed" />
    </Card>
  );
}

const SERIES = ['var(--accent)', 'var(--accent-2)', 'var(--muted)', 'var(--text)', 'var(--ring)'];

function TestCard({ plan }) {
  const { collections, today } = useMind();
  const sections = TEST_SECTIONS[plan.test] || ['Score'];
  const [editing, setEditing] = useState(false);
  const [entry, setEntry] = useState({ date: today, section: sections[0], score: '', source: '' });
  const trend = useMemo(() => scoreTrend(collections, plan.id), [collections, plan.id]);
  const latest = useMemo(() => latestScores(collections, plan.id), [collections, plan.id]);
  const shown = sections.filter((s) => trend.rows.some((r) => r.section === s));
  const s = useStore.getState;

  const planFields = [
    { key: 'examDate', label: 'Exam date', type: 'date' },
    ...sections.map((sec) => ({ key: `t_${sec}`, label: `Target: ${sec}`, type: 'number' })),
    { key: 'notes', label: 'Notes', type: 'textarea' },
  ];

  return (
    <Card>
      <SectionTitle icon="Target" action={<IconButton icon="Pencil" label={`Edit ${plan.test} plan`} onClick={() => setEditing(true)} />}>
        {plan.test}
      </SectionTitle>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Countdown date={plan.examDate} today={today} />
        {!plan.examDate && <span className="text-sm text-muted">Add your exam date when you book it.</span>}
      </div>
      <ul className="mb-3 flex flex-wrap gap-2 text-sm">
        {sections.map((sec) => (
          <li key={sec} className="rounded-xl bg-surface-2 px-3 py-2">
            <span className="block text-xs text-muted">{sec}</span>
            <strong>{latest[sec]?.score ?? '—'}</strong>
            <span className="text-muted"> / target {plan.targets?.[sec] || '—'}</span>
          </li>
        ))}
      </ul>
      {shown.length > 0 ? (
        <div className="h-48" role="img" aria-label={`${plan.test} practice scores over time`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend.points} margin={{ left: -20, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} tickLine={false} />
              <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
              <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' }} />
              {shown.length > 1 && <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text)' }} />}
              {shown.map((sec, i) => (
                <Line key={sec} type="monotone" dataKey={sec} stroke={SERIES[i % SERIES.length]} strokeWidth={2} dot={{ r: 4 }} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="text-sm text-muted">No practice scores yet. The first one is just a starting point.</p>
      )}
      <form
        className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[9rem_1fr_6rem_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          if (entry.score === '') return;
          s().add('practiceScore', { testPlanId: plan.id, date: entry.date, section: entry.section, score: Number(entry.score), source: entry.source.trim() });
          setEntry((x) => ({ ...x, score: '', source: '' }));
        }}
      >
        <input type="date" aria-label="Practice date" className={inputClass} value={entry.date} onChange={(e) => setEntry((x) => ({ ...x, date: e.target.value }))} />
        <select aria-label="Section" className={inputClass} value={entry.section} onChange={(e) => setEntry((x) => ({ ...x, section: e.target.value }))}>
          {sections.map((sec) => (
            <option key={sec}>{sec}</option>
          ))}
        </select>
        <input aria-label="Score" type="number" step="0.5" inputMode="decimal" placeholder="Score" className={inputClass} value={entry.score} onChange={(e) => setEntry((x) => ({ ...x, score: e.target.value }))} />
        <Button type="submit">Log</Button>
      </form>
      {editing && (
        <EditSheet
          collection="testPlan"
          editing={{ ...plan, ...Object.fromEntries(sections.map((sec) => [`t_${sec}`, plan.targets?.[sec] ?? ''])) }}
          onClose={() => setEditing(false)}
          fields={planFields}
          title={`${plan.test} plan`}
          removeLabel="Test plan removed"
          toRecord={(d) => {
            const targets = {};
            const rest = {};
            for (const [k, v] of Object.entries(d)) {
              if (k.startsWith('t_')) {
                if (v !== '' && v != null) targets[k.slice(2)] = Number(v);
              } else rest[k] = v;
            }
            return { ...rest, targets };
          }}
        />
      )}
    </Card>
  );
}

export default function Prep() {
  const { collections } = useMind();
  const plans = useLive(collections, 'testPlan');
  return (
    <div className="flex flex-col gap-4">
      <Launchers />
      <h2 className="font-heading text-2xl text-[color:var(--shell-text)]">Test countdowns</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        {plans.map((p) => (
          <TestCard key={p.id} plan={p} />
        ))}
      </div>
    </div>
  );
}
