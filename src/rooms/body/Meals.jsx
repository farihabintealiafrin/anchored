import { useMemo, useState } from 'react';
import { DndContext, useDraggable, PointerSensor, TouchSensor, KeyboardSensor, useSensor, useSensors } from '@dnd-kit/core';
import { format, parseISO, addDays } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import Droppable from '../today/Droppable.jsx';
import { useStore } from '../../store/index.js';
import { shiftKey } from '../../lib/days.js';
import { GROCERY_CATEGORIES } from '../../data/seed/body.js';
import { DAYS, SLOTS, slotKey, planFor, recipeCost, prepList, weekProtein, weekStartKey, money } from '../../store/selectors/body.js';
import { useMind, useLive, SectionTitle, IconButton, EditSheet } from '../mind/shared.jsx';
import { WeekPicker } from './shared.jsx';

export const weekLabel = (ws) => `${format(parseISO(ws), 'd MMM')} – ${format(addDays(parseISO(ws), 6), 'd MMM')}`;
const savePlan = (weekStart, patch) => useStore.getState().upsertKeyed('mealPlanWeek', weekStart, { weekStart, ...patch });

/** "Chickpeas (dry), 200 g, Pantry & Grains, 60" per line. */
export function parseIngredients(text) {
  return String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [name, amount = '', category = 'Other', cost = ''] = l.split(',').map((x) => x.trim());
      const m = amount.match(/^([\d.]+)\s*(.*)$/);
      const cat = GROCERY_CATEGORIES.find((c) => c.toLowerCase() === category.toLowerCase()) || 'Other';
      return { name, qty: m ? Number(m[1]) : '', unit: m ? m[2] : amount, category: cat, cost: cost === '' ? '' : Number(cost.replace(/[^\d.]/g, '')) || 0 };
    });
}
export const ingredientsText = (list) => (list || []).map((i) => [i.name, `${i.qty ?? ''} ${i.unit || ''}`.trim(), i.category, i.cost].join(', ')).join('\n');

const recipeFields = [
  { key: 'name', label: 'Recipe', wide: true },
  { key: 'servings', label: 'Servings', type: 'number' },
  { key: 'protein', label: 'Protein per serving (g)', type: 'number' },
  { key: 'lowGI', label: 'Low-GI', type: 'checkbox' },
  { key: 'prep', label: 'Prep-day step (optional)', placeholder: 'e.g. Soak chickpeas' },
  { key: 'ingredientsText', label: 'Ingredients, one per line: name, amount, category, cost', type: 'textarea', rows: 6, hint: `Categories: ${GROCERY_CATEGORIES.join(' · ')}. Costs are rough estimates in your currency.` },
];

function RecipeChip({ r, symbol }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: `meal:${r.id}` });
  return (
    <li
      ref={setNodeRef}
      style={transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined}
      className={`flex items-center gap-1 rounded-full bg-surface-2 py-1 pl-3 pr-1 text-sm ${isDragging ? 'z-10 shadow-lg' : ''}`}
    >
      <span>{r.name}</span>
      <span className="text-xs text-muted">
        {r.protein ? `${r.protein} g` : ''} · {money(recipeCost(r), symbol)}
      </span>
      <button type="button" {...listeners} {...attributes} aria-label={`Drag ${r.name} onto a day`} className="flex min-h-11 min-w-11 cursor-grab touch-none items-center justify-center rounded-full text-muted hover:bg-line">
        <Icon name="GripVertical" size={16} />
      </button>
    </li>
  );
}

function Planner({ weekStart }) {
  const { collections, settings } = useMind();
  const recipes = useLive(collections, 'meal');
  const plan = planFor(collections, weekStart);
  const slots = plan?.slots || {};
  const protein = useMemo(() => weekProtein(collections, weekStart), [collections, weekStart]);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }), useSensor(KeyboardSensor));
  const setSlot = (key, mealId) => {
    const next = { ...slots };
    if (mealId) next[key] = mealId;
    else delete next[key];
    savePlan(weekStart, { slots: next });
  };
  const target = settings.proteinTarget?.min || 90;
  return (
    <DndContext
      sensors={sensors}
      onDragEnd={({ active, over }) => {
        if (!over) return;
        setSlot(String(over.id).slice(5), String(active.id).slice(5));
      }}
    >
      <Card>
        <SectionTitle icon="Utensils" sub="Drag a recipe onto a meal, or choose it from the list in each slot.">
          This week's meals
        </SectionTitle>
        <ul className="mb-4 flex flex-wrap gap-2" aria-label="Recipes to drag">
          {recipes.map((r) => (
            <RecipeChip key={r.id} r={r} symbol={settings.currencySymbol} />
          ))}
        </ul>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DAYS.map((day, i) => (
            <div key={day} className="flex min-w-0 flex-col gap-2 rounded-2xl bg-surface-2 p-3">
              <p className="flex items-baseline justify-between text-sm font-semibold">
                {format(addDays(parseISO(weekStart), i), 'EEE d MMM')}
                <span className={`text-xs font-normal ${protein[day] >= target ? 'text-ink' : 'text-muted'}`}>{protein[day] ? `${protein[day]} g protein` : ''}</span>
              </p>
              {SLOTS.map((slot) => {
                const key = slotKey(day, slot);
                return (
                  <Droppable key={key} id={`slot:${key}`} className="rounded-xl">
                    <label className="flex flex-col gap-0.5 text-xs text-muted">
                      {slot}
                      <select aria-label={`${day} ${slot}`} className={`${inputClass} text-sm`} value={slots[key] || ''} onChange={(e) => setSlot(key, e.target.value)}>
                        <option value="">Not planned</option>
                        {recipes.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </Droppable>
                );
              })}
            </div>
          ))}
        </div>
      </Card>
    </DndContext>
  );
}

function Prep({ weekStart }) {
  const { collections } = useMind();
  const list = useMemo(() => prepList(collections, weekStart), [collections, weekStart]);
  const plan = planFor(collections, weekStart);
  const [text, setText] = useState('');
  return (
    <Card>
      <SectionTitle icon="ListChecks" sub="For your prep day. It fills itself from the week's recipes.">
        Meal-prep checklist
      </SectionTitle>
      {!list.length && <p className="mb-2 text-sm text-muted">Plan a few meals and their prep steps gather here.</p>}
      <ul className="mb-3 flex flex-col gap-1">
        {list.map((p) => (
          <li key={p.key} className="flex items-center gap-2">
            <label className="flex min-h-11 flex-1 items-center gap-2 text-sm">
              <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={p.done} onChange={(e) => savePlan(weekStart, { prepDone: { ...(plan?.prepDone || {}), [p.key]: e.target.checked } })} />
              <span className={p.done ? 'line-through opacity-70' : ''}>{p.text}</span>
            </label>
            {p.extra && <IconButton icon="X" label={`Remove ${p.text}`} onClick={() => savePlan(weekStart, { extraPrep: (plan?.extraPrep || []).filter((x) => x.id !== p.key) })} />}
          </li>
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          savePlan(weekStart, { extraPrep: [...(plan?.extraPrep || []), { id: `p-${Date.now().toString(36)}`, text: text.trim() }] });
          setText('');
        }}
      >
        <label htmlFor="prep-add" className="sr-only">
          Another prep step
        </label>
        <input id="prep-add" className={`${inputClass} min-w-0 flex-1`} placeholder="Another prep step" value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" variant="soft">
          Add
        </Button>
      </form>
    </Card>
  );
}

function Library() {
  const { collections, settings } = useMind();
  const recipes = useLive(collections, 'meal');
  const [editing, setEditing] = useState(null);
  return (
    <Card>
      <SectionTitle
        icon="Salad"
        sub="Protein, low-GI and rough cost per recipe. Edit any of them to your kitchen and prices."
        action={
          <Button variant="soft" onClick={() => setEditing({ new: true, name: '', servings: '2', protein: '', lowGI: true, prep: '', ingredientsText: '', order: Date.now() })}>
            <Icon name="Plus" size={16} /> Add
          </Button>
        }
      >
        Recipe library
      </SectionTitle>
      <ul className="grid gap-3 md:grid-cols-2">
        {recipes.map((r) => (
          <li key={r.id} className="flex flex-col gap-1 rounded-2xl bg-surface-2 p-4">
            <div className="flex items-start gap-2">
              <p className="min-w-0 flex-1 font-heading text-xl">{r.name}</p>
              <IconButton icon="Pencil" label={`Edit ${r.name}`} onClick={() => setEditing({ ...r, servings: String(r.servings ?? ''), protein: String(r.protein ?? ''), ingredientsText: ingredientsText(r.ingredients) })} />
            </div>
            <p className="flex flex-wrap gap-1 text-xs">
              {r.protein && <span className="rounded-full bg-surface px-2.5 py-1">{r.protein} g protein / serving</span>}
              {r.lowGI && <span className="rounded-full bg-surface px-2.5 py-1">low-GI</span>}
              <span className="rounded-full bg-surface px-2.5 py-1">about {money(recipeCost(r), settings.currencySymbol)}</span>
              {r.servings && <span className="rounded-full bg-surface px-2.5 py-1">serves {r.servings}</span>}
            </p>
            <p className="text-sm text-muted">{(r.ingredients || []).map((i) => i.name).join(' · ')}</p>
          </li>
        ))}
      </ul>
      <EditSheet
        collection="meal"
        editing={editing}
        onClose={() => setEditing(null)}
        fields={recipeFields}
        title={editing?.new ? 'Add a recipe' : 'Edit recipe'}
        toRecord={({ ingredientsText: t, ...d }) => ({ ...d, servings: Number(d.servings) || '', protein: Number(d.protein) || '', ingredients: parseIngredients(t) })}
        removeLabel="Recipe removed"
      />
    </Card>
  );
}

export default function Meals() {
  const { today } = useMind();
  const thisWeek = weekStartKey(today);
  const [weekStart, setWeekStart] = useState(thisWeek);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <WeekPicker weekStart={weekStart} setWeekStart={setWeekStart} thisWeek={thisWeek} shift={shiftKey} label={weekLabel(weekStart)} />
      <Planner weekStart={weekStart} />
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <Prep weekStart={weekStart} />
        <Card>
          <SectionTitle icon="ShoppingCart" sub="Everything this week's meals need, combined and grouped.">
            Grocery list
          </SectionTitle>
          <p className="text-sm">
            Your list builds itself from this plan.{' '}
            <a href={`#/body/groceries?w=${weekStart}`} className="font-semibold underline underline-offset-4">
              Open the grocery list
            </a>
          </p>
        </Card>
      </div>
      <Library />
    </div>
  );
}
