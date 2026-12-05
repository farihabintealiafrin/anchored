import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { useStore } from '../../store/index.js';
import { shiftKey } from '../../lib/days.js';
import { GROCERY_CATEGORIES } from '../../data/seed/body.js';
import { groceryList, weekStartKey, money } from '../../store/selectors/body.js';
import { useMind, useLive, SectionTitle, IconButton } from '../mind/shared.jsx';
import { WeekPicker } from './shared.jsx';
import { weekLabel } from './Meals.jsx';

const fmtQty = (i) => (i.qty ? `${i.qty} ${i.unit}`.trim() : '');

/** Ticks one line while shopping. Recipe lines are remembered by their key for the week. */
function toggle(collections, weekStart, item, checked) {
  const s = useStore.getState();
  if (item.extra) return s.update('groceryItem', item.id, { checked });
  const rec = Object.values(collections.groceryItem || {}).find((g) => !g.deletedAt && g.weekStart === weekStart && g.key === item.key);
  if (rec) s.update('groceryItem', rec.id, { checked });
  else s.add('groceryItem', { weekStart, key: item.key, checked });
}

function Pantry() {
  const { collections } = useMind();
  const items = useLive(collections, 'pantryItem', (a, b) => String(a.name).localeCompare(String(b.name)));
  const [name, setName] = useState('');
  return (
    <Card>
      <SectionTitle icon="Archive" sub="What you already have at home. These are crossed off the list for you.">
        Pantry
      </SectionTitle>
      {!items.length && <p className="mb-2 text-sm text-muted">Nothing here yet. Tap "I have this" on any grocery line, or add it here.</p>}
      <ul className="mb-3 flex flex-wrap gap-1">
        {items.map((p) => (
          <li key={p.id} className="flex items-center rounded-full bg-surface-2 pl-3 text-sm">
            {p.name}
            <IconButton icon="X" label={`Remove ${p.name} from the pantry`} onClick={() => useStore.getState().remove('pantryItem', p.id, { label: `${p.name} removed from the pantry` })} />
          </li>
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) useStore.getState().add('pantryItem', { name: name.trim(), have: true });
          setName('');
        }}
      >
        <label htmlFor="pantry-add" className="sr-only">
          Something you have
        </label>
        <input id="pantry-add" className={`${inputClass} min-w-0 flex-1`} placeholder="e.g. Turmeric" value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" variant="soft">
          Add
        </Button>
      </form>
    </Card>
  );
}

export default function Groceries() {
  const { collections, today, settings } = useMind();
  const [params, setParams] = useSearchParams();
  const thisWeek = weekStartKey(today);
  const weekStart = /^\d{4}-\d{2}-\d{2}$/.test(params.get('w') || '') ? weekStartKey(params.get('w')) : thisWeek;
  const setWeekStart = (w) => setParams(w === thisWeek ? {} : { w }, { replace: true });
  const list = useMemo(() => groceryList(collections, weekStart), [collections, weekStart]);
  const [extra, setExtra] = useState({ name: '', category: 'Other', cost: '' });
  const sym = settings.currencySymbol;
  const logged = Object.values(collections.transaction || {}).find((t) => !t.deletedAt && t.groceryWeek === weekStart);
  const groceriesCat = Object.values(collections.budgetCategory || {}).find((c) => !c.deletedAt && c.seedKey === 'groceries');
  const logToBudget = () => {
    useStore.getState().add('transaction', { date: today, type: 'expense', amount: list.checkedTotal, categoryId: groceriesCat?.id || null, note: `Groceries, week of ${weekLabel(weekStart)}`, currency: settings.currency, groceryWeek: weekStart });
    toast({ message: `Added ${money(list.checkedTotal, sym)} to Groceries in your budget.` });
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <WeekPicker weekStart={weekStart} setWeekStart={setWeekStart} thisWeek={thisWeek} shift={shiftKey} label={weekLabel(weekStart)} />
      <Card>
        <SectionTitle icon="ShoppingCart" sub="Made from this week's meal plan, combined and grouped. Tick as you shop.">
          Grocery list
        </SectionTitle>
        {list.count ? (
          <p className="mb-3 text-sm">
            {list.checkedCount} of {list.count} in the basket · estimated total <strong>{money(list.total, sym)}</strong>
          </p>
        ) : (
          <p className="mb-3 text-sm text-muted">
            Nothing here yet. <Link to="/body/meals" className="underline underline-offset-4">Plan a few meals</Link> and the list writes itself.
          </p>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          {GROCERY_CATEGORIES.filter((c) => list.groups[c]?.length).map((c) => (
            <section key={c}>
              <h3 className="mb-1 text-sm font-semibold">{c}</h3>
              <ul className="flex flex-col gap-1">
                {list.groups[c].map((i) => (
                  <li key={i.key} className="flex flex-wrap items-center gap-2 rounded-xl bg-surface-2 px-3">
                    <label className={`flex min-h-11 min-w-0 flex-1 items-center gap-2 text-sm ${i.inPantry ? 'text-muted line-through' : ''}`}>
                      <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" disabled={i.inPantry} checked={i.checked || i.inPantry} onChange={(e) => toggle(collections, weekStart, i, e.target.checked)} />
                      <span className={i.checked && !i.inPantry ? 'line-through opacity-70' : ''}>
                        {i.name} {fmtQty(i) && <span className="text-muted">· {fmtQty(i)}</span>}
                      </span>
                    </label>
                    <span className="text-xs text-muted">{i.inPantry ? 'in your pantry' : i.cost ? money(i.cost, sym) : ''}</span>
                    {!i.inPantry && !i.extra && (
                      <button type="button" className="min-h-11 text-xs underline underline-offset-4" onClick={() => useStore.getState().add('pantryItem', { name: i.name, have: true })}>
                        I have this
                      </button>
                    )}
                    {i.extra && <IconButton icon="X" label={`Remove ${i.name}`} onClick={() => useStore.getState().remove('groceryItem', i.id, { label: `${i.name} removed` })} />}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <form
          className="mt-4 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!extra.name.trim()) return;
            useStore.getState().add('groceryItem', { weekStart, name: extra.name.trim(), category: extra.category, cost: extra.cost === '' ? '' : Number(extra.cost), checked: false });
            setExtra({ name: '', category: extra.category, cost: '' });
          }}
        >
          <label className="flex min-w-40 flex-1 flex-col gap-1 text-sm font-semibold">
            Something else
            <input className={inputClass} value={extra.name} onChange={(e) => setExtra({ ...extra, name: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Aisle
            <select className={`${inputClass} !w-auto`} value={extra.category} onChange={(e) => setExtra({ ...extra, category: e.target.value })}>
              {GROCERY_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Cost ({sym})
            <input inputMode="decimal" className={`${inputClass} !w-24`} value={extra.cost} onChange={(e) => setExtra({ ...extra, cost: e.target.value.replace(/[^\d.]/g, '') })} />
          </label>
          <Button type="submit" variant="soft">
            Add
          </Button>
        </form>
        <div className="mt-4 border-t border-line pt-4">
          {logged ? (
            <p className="text-sm">
              <Icon name="Check" size={16} className="mr-1 text-accent" />
              {money(logged.amount, sym)} for this week is in your budget.
            </p>
          ) : (
            <Button disabled={!list.checkedTotal} onClick={logToBudget}>
              <Icon name="Wallet" size={16} /> Add {money(list.checkedTotal, sym)} to my budget
            </Button>
          )}
        </div>
      </Card>
      <Pantry />
    </div>
  );
}
