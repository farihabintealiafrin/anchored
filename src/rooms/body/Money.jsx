import { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { format, parseISO, addMonths } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { useStore } from '../../store/index.js';
import { monthKey, monthLabel, monthSummary, monthTrend, txIn, categoriesSorted, savingsProgress, money } from '../../store/selectors/body.js';
import { useMind, useLive, SectionTitle, IconButton, EditSheet, Countdown } from '../mind/shared.jsx';
import { TOOLTIP, Meter } from './shared.jsx';

const shiftMonth = (m, n) => format(addMonths(parseISO(`${m}-01`), n), 'yyyy-MM');
const saveMonth = (month, patch) => useStore.getState().upsertKeyed('budgetMonth', month, { month, ...patch });
const TYPES = [
  { value: 'expense', label: 'Spent' },
  { value: 'income', label: 'Came in' },
  { value: 'saving', label: 'Saved' },
];

function Overview({ month, sum, sym }) {
  const { plan } = sum;
  return (
    <Card>
      <SectionTitle icon="Wallet" sub={plan.inherited ? "Carried over from last month's plan. Change anything and it becomes this month's own." : 'Your allowance or income, and where it goes.'}>
        {monthLabel(month)}
      </SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Income / allowance ({sym})
          <input
            key={`${month}-${plan.income}`}
            inputMode="decimal"
            className={inputClass}
            defaultValue={plan.income ?? ''}
            onBlur={(e) => {
              const v = e.target.value.replace(/[^\d.]/g, '');
              if (v !== String(plan.income ?? '') || plan.inherited) saveMonth(month, { income: v === '' ? '' : Number(v), limits: plan.limits || {} });
            }}
          />
        </label>
        {[
          ['Spent', sum.spent],
          ['Saved', sum.saved],
          ['Left', sum.remaining],
        ].map(([label, v]) => (
          <div key={label} className="rounded-2xl bg-surface-2 p-3">
            <p className="text-xs uppercase tracking-widest text-muted">{label}</p>
            <p className="font-heading text-2xl tabular-nums">{money(v, sym)}</p>
          </div>
        ))}
      </div>
      {sum.remaining < 0 && <p className="mt-2 text-sm text-muted">A little over this month. That happens. Next month is a fresh page.</p>}
    </Card>
  );
}

function Categories({ month, sum, sym }) {
  const { collections } = useMind();
  const [editing, setEditing] = useState(null);
  const chart = sum.rows.filter((r) => r.budget || r.spent);
  const setLimit = (id, v) => saveMonth(month, { income: sum.plan.income ?? '', limits: { ...(sum.plan.limits || {}), [id]: v === '' ? '' : Number(v) } });
  return (
    <Card>
      <SectionTitle
        icon="PiggyBank"
        sub="Set a budget for each, and see what's been spent."
        action={
          <Button variant="soft" onClick={() => setEditing({ new: true, name: '', icon: 'Wallet', order: Date.now() })}>
            <Icon name="Plus" size={16} /> Category
          </Button>
        }
      >
        Categories
      </SectionTitle>
      <ul className="grid gap-2 md:grid-cols-2">
        {sum.rows.map((r) => {
          const cat = collections.budgetCategory?.[r.id];
          return (
            <li key={r.id} className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-3">
              <div className="flex items-center gap-2">
                <Icon name={r.icon || 'Wallet'} size={18} className="text-accent" />
                <span className="min-w-0 flex-1 text-sm font-semibold">
                  {r.name}
                  {cat?.hint && <span className="block text-xs font-normal text-muted">{cat.hint}</span>}
                </span>
                {r.id !== 'none' && (
                  <input
                    key={`${month}-${r.id}-${r.budget}`}
                    aria-label={`Budget for ${r.name}`}
                    inputMode="decimal"
                    className={`${inputClass} !w-24 text-right`}
                    defaultValue={r.budget || ''}
                    placeholder="Budget"
                    onBlur={(e) => {
                      const v = e.target.value.replace(/[^\d.]/g, '');
                      if (v !== String(r.budget || '')) setLimit(r.id, v);
                    }}
                  />
                )}
                {cat && <IconButton icon="Pencil" label={`Edit ${r.name}`} onClick={() => setEditing(cat)} />}
              </div>
              <Meter value={r.budget ? r.spent / r.budget : 0} label={`${r.name} spent of budget`} />
              <p className="text-xs text-muted">
                {money(r.spent, sym)} spent{r.budget ? ` of ${money(r.budget, sym)}` : ''}
              </p>
            </li>
          );
        })}
      </ul>
      {chart.length > 0 && (
        <div className="mt-4 w-full" style={{ height: Math.max(160, chart.length * 44 + 40) }}>
          <ResponsiveContainer>
            <BarChart data={chart} layout="vertical" margin={{ left: 0, right: 16, top: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
              <XAxis type="number" stroke="var(--muted)" fontSize={12} tickLine={false} />
              <YAxis type="category" dataKey="name" width={104} stroke="var(--muted)" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'var(--surface-2)' }} contentStyle={TOOLTIP} formatter={(v) => money(v, sym)} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text)' }} />
              <Bar dataKey="budget" name="Budget" fill="var(--muted)" radius={[0, 6, 6, 0]} />
              <Bar dataKey="spent" name="Spent" fill="var(--accent)" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      <EditSheet
        collection="budgetCategory"
        editing={editing}
        onClose={() => setEditing(null)}
        fields={[{ key: 'name', label: 'Category' }, { key: 'hint', label: 'Note (optional)' }]}
        title={editing?.new ? 'Add a category' : 'Edit category'}
        removeLabel="Category removed"
      />
    </Card>
  );
}

function AddTransaction({ sym }) {
  const { collections, today, settings } = useMind();
  const cats = useMemo(() => categoriesSorted(collections), [collections]);
  const goals = useLive(collections, 'savingsGoal');
  const blank = { type: 'expense', amount: '', categoryId: '', note: '', date: today, savingsGoalId: '' };
  const [d, setD] = useState(blank);
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }));
  const savingsCat = cats.find((c) => c.savings);
  return (
    <form
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        const amount = Number(d.amount);
        if (!amount) return;
        const categoryId = d.type === 'saving' ? savingsCat?.id || null : d.type === 'income' ? null : d.categoryId || null;
        useStore.getState().add('transaction', { ...d, amount, categoryId, savingsGoalId: d.type === 'saving' ? d.savingsGoalId || null : null, currency: settings.currency });
        toast({ message: d.type === 'saving' ? 'Saved. Future you says thank you.' : 'Noted.' });
        setD({ ...blank, type: d.type, categoryId: d.categoryId });
      }}
    >
      <div className="flex flex-wrap gap-1 sm:col-span-2 lg:col-span-3" role="group" aria-label="Kind">
        {TYPES.map((t) => (
          <button key={t.value} type="button" aria-pressed={d.type === t.value} onClick={() => set('type', t.value)} className={`min-h-11 rounded-full px-4 text-sm ${d.type === t.value ? 'bg-accent text-accent-ink' : 'bg-surface-2'}`}>
            {t.label}
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Amount ({sym})
        <input inputMode="decimal" className={inputClass} value={d.amount} onChange={(e) => set('amount', e.target.value.replace(/[^\d.]/g, ''))} />
      </label>
      {d.type === 'expense' && (
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Category
          <select className={inputClass} value={d.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
            <option value="">Not sorted yet</option>
            {cats.filter((c) => !c.savings).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {d.type === 'saving' && (
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Toward
          <select className={inputClass} value={d.savingsGoalId} onChange={(e) => set('savingsGoalId', e.target.value)}>
            <option value="">General savings</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Date
        <input type="date" className={inputClass} value={d.date} onChange={(e) => set('date', e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
        Note
        <input className={inputClass} value={d.note} onChange={(e) => set('note', e.target.value)} />
      </label>
      <div className="flex items-end">
        <Button type="submit">Add</Button>
      </div>
    </form>
  );
}

function Transactions({ month, sym }) {
  const { collections } = useMind();
  const list = useMemo(() => txIn(collections, month), [collections, month]);
  const cats = collections.budgetCategory || {};
  const [editing, setEditing] = useState(null);
  const catOptions = [{ value: '', label: 'Not sorted yet' }, ...categoriesSorted(collections).map((c) => ({ value: c.id, label: c.name }))];
  return (
    <Card>
      <SectionTitle icon="Coins" sub="Quick add from anywhere with the (+) button, too.">
        Money in and out
      </SectionTitle>
      <AddTransaction sym={sym} />
      <ul className="mt-4 flex flex-col divide-y divide-[var(--border)] text-sm">
        {list.map((t) => (
          <li key={t.id} className="flex items-center gap-2 py-1">
            <span className="w-14 text-xs text-muted">{t.date ? format(parseISO(t.date), 'd MMM') : ''}</span>
            <span className="min-w-0 flex-1">
              {t.private ? 'Sadaqah (note kept private)' : t.note || (t.type === 'income' ? 'Income' : t.type === 'saving' ? 'Saving' : 'Spent')}
              <span className="block text-xs text-muted">{t.type === 'income' ? 'Came in' : cats[t.categoryId]?.name || 'Not sorted yet'}</span>
            </span>
            <span className="tabular-nums">
              {t.type === 'income' ? '+' : ''}
              {money(t.amount, sym)}
            </span>
            <IconButton icon="Pencil" label={`Edit ${t.private ? 'private entry' : t.note || 'entry'}`} onClick={() => setEditing({ ...t, amount: String(t.amount ?? ''), categoryId: t.categoryId || '' })} />
          </li>
        ))}
      </ul>
      {!list.length && <p className="mt-3 text-sm text-muted">Nothing here yet this month.</p>}
      <EditSheet
        collection="transaction"
        editing={editing}
        onClose={() => setEditing(null)}
        fields={[
          { key: 'amount', label: `Amount (${sym})`, type: 'number' },
          { key: 'date', label: 'Date', type: 'date' },
          { key: 'categoryId', label: 'Category', type: 'select', options: catOptions },
          { key: 'note', label: 'Note', wide: true },
        ]}
        title="Edit entry"
        toRecord={(d) => ({ ...d, amount: Number(d.amount) || 0, categoryId: d.categoryId || null })}
        removeLabel="Entry removed"
      />
    </Card>
  );
}

function Trend({ month, sym }) {
  const { collections } = useMind();
  const rows = useMemo(() => monthTrend(collections, month), [collections, month]);
  return (
    <Card>
      <SectionTitle icon="TrendingUp" sub="The last six months, spent and saved.">
        Month by month
      </SectionTitle>
      {rows.some((r) => r.spent || r.saved) ? (
        <div className="h-56 w-full">
          <ResponsiveContainer>
            <BarChart data={rows} margin={{ left: -8, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} tickLine={false} />
              <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'var(--surface-2)' }} contentStyle={TOOLTIP} formatter={(v) => money(v, sym)} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text)' }} />
              <Bar dataKey="spent" name="Spent" fill="var(--accent)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="saved" name="Saved" fill="var(--muted)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="text-sm text-muted">After a month or two of entries, the shape of it shows here.</p>
      )}
    </Card>
  );
}

const goalFields = [
  { key: 'name', label: 'Saving for', placeholder: 'e.g. Application fees, IELTS, a laptop', wide: true },
  { key: 'target', label: 'Target', type: 'number' },
  { key: 'startingAmount', label: 'Already put aside', type: 'number' },
  { key: 'deadline', label: 'By (optional)', type: 'date' },
];

function Savings({ sym }) {
  const { collections, today, settings } = useMind();
  const goals = useLive(collections, 'savingsGoal');
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState({});
  const savingsCat = categoriesSorted(collections).find((c) => c.savings);
  return (
    <Card>
      <SectionTitle
        icon="PiggyBank"
        sub="Application fees, IELTS or GRE, a laptop. Every small amount moves the ring."
        action={
          <Button variant="soft" onClick={() => setEditing({ new: true, name: '', target: '', startingAmount: '', deadline: '' })}>
            <Icon name="Plus" size={16} /> Goal
          </Button>
        }
      >
        Savings goals
      </SectionTitle>
      {!goals.length && <p className="text-sm text-muted">Nothing here yet. What would you love to have saved for?</p>}
      <ul className="grid gap-3 md:grid-cols-2">
        {goals.map((g) => {
          const p = savingsProgress(collections, g);
          return (
            <li key={g.id} className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-4">
              <div className="flex items-start gap-2">
                <p className="min-w-0 flex-1 font-heading text-xl">{g.name || 'A goal'}</p>
                <IconButton icon="Pencil" label={`Edit ${g.name}`} onClick={() => setEditing({ ...g, target: String(g.target ?? ''), startingAmount: String(g.startingAmount ?? '') })} />
              </div>
              <Meter value={p.pct} label={`${g.name} saved`} />
              <p className="flex flex-wrap items-center gap-2 text-sm">
                {money(p.saved, sym)} of {money(p.target, sym)} · {Math.round(p.pct * 100)}%{g.deadline && <Countdown date={g.deadline} today={today} />}
              </p>
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const amount = Number(adding[g.id]);
                  if (!amount) return;
                  useStore.getState().add('transaction', { date: today, type: 'saving', amount, categoryId: savingsCat?.id || null, savingsGoalId: g.id, note: `Toward ${g.name}`, currency: settings.currency });
                  setAdding({ ...adding, [g.id]: '' });
                  toast({ message: `Added to ${g.name}. Little by little.` });
                }}
              >
                <label htmlFor={`add-${g.id}`} className="sr-only">
                  Amount to add to {g.name}
                </label>
                <input id={`add-${g.id}`} inputMode="decimal" placeholder={`Add ${sym}`} className={`${inputClass} min-w-0 flex-1`} value={adding[g.id] || ''} onChange={(e) => setAdding({ ...adding, [g.id]: e.target.value.replace(/[^\d.]/g, '') })} />
                <Button type="submit" variant="ghost">
                  Add
                </Button>
              </form>
            </li>
          );
        })}
      </ul>
      <EditSheet
        collection="savingsGoal"
        editing={editing}
        onClose={() => setEditing(null)}
        fields={goalFields}
        title={editing?.new ? 'A new savings goal' : 'Edit goal'}
        toRecord={(d) => ({ ...d, target: Number(d.target) || 0, startingAmount: Number(d.startingAmount) || 0 })}
        removeLabel="Goal removed"
      />
    </Card>
  );
}

function Sadaqah({ month, sum, sym }) {
  const { collections, today, settings } = useMind();
  const giving = categoriesSorted(collections).find((c) => c.giving);
  const list = txIn(collections, month).filter((t) => giving && t.categoryId === giving.id);
  const [d, setD] = useState({ amount: '', note: '', private: true });
  const [shown, setShown] = useState({});
  return (
    <Card>
      <SectionTitle icon="HandHeart" sub="A quiet space for giving. Notes stay private unless you open them.">
        Sadaqah
      </SectionTitle>
      <p className="mb-3 text-sm">{sum.giving ? `${money(sum.giving, sym)} given in ${monthLabel(month)}. May it be accepted.` : 'Nothing noted this month. Even a smile is sadaqah.'}</p>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const amount = Number(d.amount);
          if (!amount) return;
          useStore.getState().add('transaction', { date: today, type: 'expense', amount, categoryId: giving?.id || null, note: d.note.trim(), private: d.private, currency: settings.currency });
          setD({ amount: '', note: '', private: true });
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Amount ({sym})
          <input inputMode="decimal" className={`${inputClass} !w-28`} value={d.amount} onChange={(e) => setD({ ...d, amount: e.target.value.replace(/[^\d.]/g, '') })} />
        </label>
        <label className="flex min-w-40 flex-1 flex-col gap-1 text-sm font-semibold">
          Note (optional)
          <input className={inputClass} value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={d.private} onChange={(e) => setD({ ...d, private: e.target.checked })} />
          Keep the note private
        </label>
        <Button type="submit" variant="soft">
          Add
        </Button>
      </form>
      {list.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 text-sm">
          {list.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-2">
              <span className="w-14 text-xs text-muted">{format(parseISO(t.date), 'd MMM')}</span>
              <span className="tabular-nums">{money(t.amount, sym)}</span>
              {t.note &&
                (t.private && !shown[t.id] ? (
                  <button type="button" className="min-h-11 text-xs underline underline-offset-4" onClick={() => setShown({ ...shown, [t.id]: true })}>
                    Show note
                  </button>
                ) : (
                  <span className="text-muted">{t.note}</span>
                ))}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function Money() {
  const { collections, today, settings } = useMind();
  const [month, setMonth] = useState(monthKey(today));
  const sum = useMemo(() => monthSummary(collections, month), [collections, month]);
  const sym = settings.currencySymbol || '৳';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Month">
        <button type="button" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))} className="flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-surface-2">
          <Icon name="ChevronLeft" size={18} />
        </button>
        <span className="min-w-32 text-center text-sm font-semibold">{monthLabel(month)}</span>
        <button type="button" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))} className="flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-surface-2">
          <Icon name="ChevronRight" size={18} />
        </button>
      </div>
      <Overview month={month} sum={sum} sym={sym} />
      <Transactions month={month} sym={sym} />
      <Categories month={month} sum={sum} sym={sym} />
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <Trend month={month} sym={sym} />
        <Sadaqah month={month} sum={sum} sym={sym} />
      </div>
      <Savings sym={sym} />
    </div>
  );
}
