import { useMemo, useState } from 'react';
import { DndContext, useDraggable, PointerSensor, TouchSensor, KeyboardSensor, useSensor, useSensors } from '@dnd-kit/core';
import { format, parseISO, addDays } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import Droppable from '../today/Droppable.jsx';
import { useStore } from '../../store/index.js';
import { toast } from '../../components/ui/toastStore.js';
import { shiftKey } from '../../lib/days.js';
import { GROCERY_CATEGORIES, RECIPE_CATEGORIES, RECIPE_TAGS, PREP_SECTIONS, KEEPS_FOR } from '../../data/seed/body.js';
import { DAYS, SLOTS, slotKey, planFor, recipeCost, prepList, weekProtein, weekStartKey, money, recipesIn, recipeCategoryCounts, recipeSteps, dayIndexIn, scaleRecipe, missingIngredients } from '../../store/selectors/body.js';
import { useMind, useLive, SectionTitle, IconButton, EditSheet, chip } from '../mind/shared.jsx';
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
  { key: 'category', label: 'Category', type: 'select', options: RECIPE_CATEGORIES },
  { key: 'servings', label: 'Servings', type: 'number' },
  { key: 'protein', label: 'Protein per serving (g)', type: 'number' },
  { key: 'lowGI', label: 'Low-GI', type: 'checkbox' },
  { key: 'prep', label: 'Prep-day step (optional)', placeholder: 'e.g. Soak chickpeas' },
  { key: 'ingredientsText', label: 'Ingredients, one per line: name, amount, category, cost', type: 'textarea', rows: 6, hint: `Categories: ${GROCERY_CATEGORIES.join(' · ')}. Costs are rough estimates in your currency.` },
  { key: 'instructions', label: 'How to make it, one step per line', type: 'textarea', rows: 7 },
  { key: 'tags', label: 'Good for', type: 'tags', options: RECIPE_TAGS },
];

/** Recipes grouped by category, for the slot dropdowns. */
function RecipeOptions({ recipes }) {
  const groups = RECIPE_CATEGORIES.map((c) => [c, recipes.filter((r) => (r.category || 'Other') === c)]).filter(([, l]) => l.length);
  const rest = recipes.filter((r) => !RECIPE_CATEGORIES.includes(r.category));
  return (
    <>
      {groups.map(([c, list]) => (
        <optgroup key={c} label={c}>
          {list.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </optgroup>
      ))}
      {rest.map((r) => (
        <option key={r.id} value={r.id}>
          {r.name}
        </option>
      ))}
    </>
  );
}

/** A category dropdown with counts. `value` '' means all. */
function CategorySelect({ id, recipes, value, onChange, label = 'Category' }) {
  const counts = recipeCategoryCounts(recipes);
  const cats = [...RECIPE_CATEGORIES, ...[...counts.keys()].filter((c) => !RECIPE_CATEGORIES.includes(c))].filter((c) => counts.get(c));
  return (
    <label htmlFor={id} className="flex flex-col gap-1 text-xs font-semibold">
      {label}
      <select id={id} className={`${inputClass} text-sm`} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All recipes ({recipes.length})</option>
        {cats.map((c) => (
          <option key={c} value={c}>
            {c} ({counts.get(c)})
          </option>
        ))}
      </select>
    </label>
  );
}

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
  const { collections, settings, today } = useMind();
  const recipes = useLive(collections, 'meal');
  const plan = planFor(collections, weekStart);
  const slots = plan?.slots || {};
  const protein = useMemo(() => weekProtein(collections, weekStart), [collections, weekStart]);
  const [day, setDay] = useState(() => dayIndexIn(weekStart, today));
  const [trayCat, setTrayCat] = useState('');
  const trayOpen = settings.mealTrayHidden !== true;
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }), useSensor(KeyboardSensor));
  const setSlot = (key, mealId) => {
    const next = { ...slots };
    if (mealId) next[key] = mealId;
    else delete next[key];
    savePlan(weekStart, { slots: next });
  };
  const target = settings.proteinTarget?.min || 90;
  const dateOf = (i) => addDays(parseISO(weekStart), i);
  const tray = recipesIn(recipes, trayCat);
  return (
    <DndContext
      sensors={sensors}
      onDragEnd={({ active, over }) => {
        if (!over) return;
        setSlot(String(over.id).slice(5), String(active.id).slice(5));
      }}
    >
      <Card>
        <SectionTitle
          icon="Utensils"
          sub="Drag a recipe onto a meal, or choose it from the list in each slot."
          action={
            <Button variant="soft" aria-expanded={trayOpen} aria-controls="meal-tray" onClick={() => useStore.getState().setSingleton('settings', { mealTrayHidden: trayOpen })}>
              <Icon name={trayOpen ? 'ChevronUp' : 'ChevronDown'} size={16} /> {trayOpen ? 'Hide recipes' : 'Show recipes'}
            </Button>
          }
        >
          This week's meals
        </SectionTitle>
        {trayOpen && (
          <div id="meal-tray" className="mb-4 flex flex-col gap-2 rounded-2xl border border-line p-3">
            <div className="max-w-xs">
              <CategorySelect id="tray-cat" recipes={recipes} value={trayCat} onChange={setTrayCat} label="Show" />
            </div>
            <ul className="flex max-h-56 flex-wrap gap-2 overflow-y-auto" aria-label="Recipes to drag">
              {tray.map((r) => (
                <RecipeChip key={r.id} r={r} symbol={settings.currencySymbol} />
              ))}
            </ul>
          </div>
        )}
        {/* On a phone: one day at a time, picked from a dropdown. Wider screens see the whole week. */}
        <label htmlFor="meal-day" className="mb-3 flex flex-col gap-1 text-sm font-semibold md:hidden">
          Day
          <select id="meal-day" className={inputClass} value={day} onChange={(e) => setDay(Number(e.target.value))}>
            {DAYS.map((d, i) => (
              <option key={d} value={i}>
                {format(dateOf(i), 'EEEE d MMM')}
                {protein[d] ? ` · ${protein[d]} g protein` : ''}
              </option>
            ))}
          </select>
        </label>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {DAYS.map((d, i) => (
            <div key={d} data-testid={`meal-day-${d}`} className={`${i === day ? 'flex' : 'hidden'} min-w-0 flex-col gap-2 rounded-2xl bg-surface-2 p-3 md:flex`}>
              <p className="flex items-baseline justify-between text-sm font-semibold">
                {format(dateOf(i), 'EEE d MMM')}
                <span className={`text-xs font-normal ${protein[d] >= target ? 'text-ink' : 'text-muted'}`}>{protein[d] ? `${protein[d]} g protein` : ''}</span>
              </p>
              {SLOTS.map((slot) => {
                const key = slotKey(d, slot);
                return (
                  <Droppable key={key} id={`slot:${key}`} className="rounded-xl">
                    <label className="flex flex-col gap-0.5 text-xs text-muted">
                      {slot}
                      <select aria-label={`${d} ${slot}`} className={`${inputClass} text-sm`} value={slots[key] || ''} onChange={(e) => setSlot(key, e.target.value)}>
                        <option value="">Not planned</option>
                        <RecipeOptions recipes={recipes} />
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
  const [section, setSection] = useState(PREP_SECTIONS[0].key);
  const [ideasOpen, setIdeasOpen] = useState(false);
  const extras = plan?.extraPrep || [];
  const addStep = (t, sec) => savePlan(weekStart, { extraPrep: [...extras, { id: `p-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, text: t, section: sec }] });
  const sections = [{ key: 'recipes', label: "From this week's recipes", staples: [] }, ...PREP_SECTIONS, { key: 'other', label: 'Other', staples: [] }];
  const done = list.filter((p) => p.done).length;
  return (
    <Card>
      <SectionTitle icon="ListChecks" sub="For your prep day, in sections. Recipe steps gather here by themselves.">
        Meal-prep checklist
      </SectionTitle>
      {list.length > 0 && (
        <p className="mb-2 text-sm text-muted">
          {done} of {list.length} done
        </p>
      )}
      <div className="flex flex-col gap-3">
        {sections.map((sec) => {
          const items = list.filter((p) => p.section === sec.key);
          const ideas = ideasOpen ? sec.staples.filter((t) => !extras.some((x) => x.text === t)) : [];
          if (!items.length && !ideas.length && sec.key !== 'recipes') return null;
          return (
            <section key={sec.key} aria-label={sec.label} className="rounded-2xl bg-surface-2 p-3">
              <h3 className="text-sm font-semibold">{sec.label}</h3>
              {sec.key === 'recipes' && !items.length && <p className="text-sm text-muted">Plan a few meals and their prep steps gather here.</p>}
              <ul className="flex flex-col">
                {items.map((p) => (
                  <li key={p.key} className="flex items-center gap-2">
                    <label className="flex min-h-11 flex-1 items-center gap-2 text-sm">
                      <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={p.done} onChange={(e) => savePlan(weekStart, { prepDone: { ...(plan?.prepDone || {}), [p.key]: e.target.checked } })} />
                      <span className={p.done ? 'line-through opacity-70' : ''}>{p.text}</span>
                    </label>
                    {p.extra && <IconButton icon="X" label={`Remove ${p.text}`} onClick={() => savePlan(weekStart, { extraPrep: extras.filter((x) => x.id !== p.key) })} />}
                  </li>
                ))}
              </ul>
              {ideas.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1" role="group" aria-label={`Ideas for ${sec.label}`}>
                  {ideas.map((t) => (
                    <button key={t} type="button" onClick={() => addStep(t, sec.key)} className="flex min-h-11 items-center gap-1 rounded-full bg-surface px-3 text-xs hover:bg-line">
                      <Icon name="Plus" size={12} /> {t}
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
      <Button variant="ghost" className="mt-2" aria-expanded={ideasOpen} onClick={() => setIdeasOpen(!ideasOpen)}>
        <Icon name={ideasOpen ? 'ChevronUp' : 'Lightbulb'} size={16} /> {ideasOpen ? 'Hide prep ideas' : 'Prep ideas by section'}
      </Button>
      <form
        className="mt-3 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          addStep(text.trim(), section);
          setText('');
        }}
      >
        <label htmlFor="prep-add" className="sr-only">
          Another prep step
        </label>
        <input id="prep-add" className={`${inputClass} min-w-0 flex-1`} placeholder="Another prep step" value={text} onChange={(e) => setText(e.target.value)} />
        <label htmlFor="prep-section" className="sr-only">
          Section
        </label>
        <select id="prep-section" className={`${inputClass} !w-auto`} value={section} onChange={(e) => setSection(e.target.value)}>
          {[...PREP_SECTIONS, { key: 'other', label: 'Other' }].map((x) => (
            <option key={x.key} value={x.key}>
              {x.label}
            </option>
          ))}
        </select>
        <Button type="submit" variant="soft">
          Add
        </Button>
      </form>
      <details className="mt-3 rounded-2xl bg-surface-2 p-3 text-sm">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">How long things keep</summary>
        <ul className="flex flex-col gap-1">
          {KEEPS_FOR.map(([what, how]) => (
            <li key={what}>
              <strong>{what}:</strong> {how}
            </li>
          ))}
        </ul>
        <p className="mt-1 text-xs text-muted">General guidance. Trust your nose and eyes too.</p>
      </details>
    </Card>
  );
}

/** One recipe, full size: ingredients, steps, and a quick way to plan it. */
function RecipeDetail({ r, weekStart, onEdit, onClose }) {
  const { collections, settings } = useMind();
  const plan = planFor(collections, weekStart);
  const [d, setD] = useState(DAYS[0]);
  const [slot, setSlot] = useState(r.category === 'Breakfast' ? 'Breakfast' : r.category === 'Snacks' || r.category === 'Sweet treats' || r.category === 'Drinks' ? 'Snack' : 'Lunch');
  const steps = recipeSteps(r);
  const scalable = (r.ingredients || []).map((i, n) => ({ ...i, n })).filter((i) => Number(i.qty) > 0);
  const [scaleBy, setScaleBy] = useState(scalable[0]?.n ?? -1);
  const [have, setHave] = useState('');
  const scaled = useMemo(() => scaleRecipe(r, scaleBy, have), [r, scaleBy, have]);
  const shownIngredients = scaled.ingredients;
  const sendMissing = () => {
    const missing = missingIngredients(collections, r, weekStart, shownIngredients);
    if (!missing.length) return toast({ message: 'Everything is already on this week\'s list or in your pantry.' });
    for (const i of missing) {
      useStore.getState().add('groceryItem', { weekStart, name: i.name, qty: i.qty === '' ? '' : i.qty, unit: i.unit || '', category: i.category || 'Other', cost: i.cost === '' || i.cost == null ? '' : Math.round(Number(i.cost) * scaled.factor), checked: false, mealId: r.id });
    }
    toast({ message: `${missing.length} ${missing.length === 1 ? 'thing' : 'things'} added to this week's grocery list.` });
  };
  return (
    <Modal open onClose={onClose} title={r.name} variant="sheet" wide>
      <p className="mb-3 flex flex-wrap gap-1 text-xs">
        {r.category && <span className="rounded-full bg-surface-2 px-2.5 py-1">{r.category}</span>}
        {r.protein ? <span className="rounded-full bg-surface-2 px-2.5 py-1">{r.protein} g protein / serving</span> : null}
        {r.lowGI && <span className="rounded-full bg-surface-2 px-2.5 py-1">low-GI</span>}
        <span className="rounded-full bg-surface-2 px-2.5 py-1">about {money(recipeCost(r), settings.currencySymbol)}</span>
        {r.servings && <span className="rounded-full bg-surface-2 px-2.5 py-1">serves {r.servings}</span>}
        {(r.tags || []).map((t) => (
          <span key={t} className="rounded-full bg-surface-2 px-2.5 py-1">
            {t}
          </span>
        ))}
      </p>
      <div className="grid gap-4 md:grid-cols-[2fr_3fr]">
        <section>
          <h3 className="mb-1 font-heading text-xl">Ingredients</h3>
          {scaled.factor !== 1 && <p className="mb-1 text-xs text-muted">Scaled ×{Math.round(scaled.factor * 100) / 100} from what you have.</p>}
          <ul className="flex flex-col gap-1 text-sm">
            {shownIngredients.map((i, n) => (
              <li key={`${i.name}-${n}`} className="flex gap-2">
                <span className="text-muted">{`${i.qty ?? ''} ${i.unit || ''}`.trim()}</span>
                <span>{i.name}</span>
              </li>
            ))}
          </ul>
          {r.prep && (
            <p className="mt-2 text-sm">
              <span className="text-muted">Prep day: </span>
              {r.prep}
            </p>
          )}
          {scalable.length > 0 && (
            <fieldset className="mt-3 flex flex-col gap-2 rounded-2xl border border-line p-3">
              <legend className="px-1 text-sm font-semibold">Scale to What I Have</legend>
              <div className="flex flex-wrap items-end gap-2">
                <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-semibold">
                  Ingredient
                  <select className={`${inputClass} text-sm`} value={scaleBy} onChange={(e) => setScaleBy(Number(e.target.value))}>
                    {scalable.map((i) => (
                      <option key={i.n} value={i.n}>
                        {i.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex w-28 flex-col gap-1 text-xs font-semibold">
                  I have ({(r.ingredients || [])[scaleBy]?.unit || 'amount'})
                  <input inputMode="decimal" className={`${inputClass} text-sm`} value={have} placeholder={String((r.ingredients || [])[scaleBy]?.qty ?? '')} onChange={(e) => setHave(e.target.value.replace(/[^\d.]/g, ''))} />
                </label>
                {have && (
                  <Button variant="ghost" onClick={() => setHave('')}>
                    Reset
                  </Button>
                )}
              </div>
            </fieldset>
          )}
          <Button variant="soft" className="mt-3" onClick={sendMissing}>
            <Icon name="ShoppingCart" size={16} /> Send missing to groceries
          </Button>
        </section>
        <section>
          <h3 className="mb-1 font-heading text-xl">How to Make It</h3>
          {steps.length ? (
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm leading-relaxed">
              {steps.map((st, n) => (
                <li key={n}>{st}</li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted">No steps yet. Want to write how you make it?</p>
          )}
        </section>
      </div>
      <form
        className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          savePlan(weekStart, { slots: { ...(plan?.slots || {}), [slotKey(d, slot)]: r.id } });
          toast({ message: `Planned for ${d} ${slot.toLowerCase()}.` });
        }}
      >
        <label className="flex flex-col gap-1 text-xs font-semibold">
          Day
          <select className={`${inputClass} text-sm`} value={d} onChange={(e) => setD(e.target.value)}>
            {DAYS.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold">
          Meal
          <select className={`${inputClass} text-sm`} value={slot} onChange={(e) => setSlot(e.target.value)}>
            {SLOTS.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="soft">
          Add to this week
        </Button>
        <Button variant="ghost" className="ml-auto" onClick={onEdit}>
          <Icon name="Pencil" size={16} /> Edit
        </Button>
      </form>
      <p className="mt-3 text-xs text-muted">General food ideas for steady energy, not medical advice.</p>
    </Modal>
  );
}

const editDraft = (r) => ({ ...r, category: r.category || RECIPE_CATEGORIES[1], tags: r.tags || [], instructions: r.instructions || '', servings: String(r.servings ?? ''), protein: String(r.protein ?? ''), ingredientsText: ingredientsText(r.ingredients) });

function Library({ weekStart }) {
  const { collections } = useMind();
  const recipes = useLive(collections, 'meal');
  const [editing, setEditing] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const shown = recipesIn(recipes, cat, q).filter((r) => !tag || (r.tags || []).includes(tag));
  const open = openId && !collections.meal?.[openId]?.deletedAt && collections.meal?.[openId];
  return (
    <Card>
      <SectionTitle
        icon="Salad"
        sub="Tap a recipe for its ingredients and steps. Edit any of them to your kitchen and prices."
        action={
          <Button variant="soft" onClick={() => setEditing({ new: true, name: '', category: cat || 'Mains', servings: '2', protein: '', lowGI: true, prep: '', ingredientsText: '', instructions: '', tags: [], order: Date.now() })}>
            <Icon name="Plus" size={16} /> Add
          </Button>
        }
      >
        Recipe library
      </SectionTitle>
      <div className="mb-3 grid gap-2 sm:grid-cols-2">
        <CategorySelect id="lib-cat" recipes={recipes} value={cat} onChange={setCat} label="What are you in the mood for?" />
        <label htmlFor="lib-q" className="flex flex-col gap-1 text-xs font-semibold">
          Search
          <input id="lib-q" type="search" className={`${inputClass} text-sm`} placeholder="An ingredient or a name" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>
      <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Good for">
        {['', ...RECIPE_TAGS].map((t) => (
          <button key={t || 'all'} type="button" aria-pressed={tag === t} onClick={() => setTag(t)} className={`${chip(tag === t)} text-xs`}>
            {t || 'Anything'}
          </button>
        ))}
      </div>
      {!shown.length && <p className="text-sm text-muted">Nothing here yet. Want to try another category, or add one you love?</p>}
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => setOpenId(r.id)} className="flex h-full min-h-11 w-full flex-col items-start gap-1 rounded-2xl bg-surface-2 p-3 text-left hover:bg-line">
              <span className="text-[11px] uppercase tracking-widest text-muted">{r.category || 'Recipe'}</span>
              <span className="font-semibold leading-snug">{r.name}</span>
              <span className="text-xs text-muted">{[r.protein ? `${r.protein} g protein` : '', r.lowGI ? 'low-GI' : ''].filter(Boolean).join(' · ')}</span>
            </button>
          </li>
        ))}
      </ul>
      {open && !editing && (
        <RecipeDetail
          r={open}
          weekStart={weekStart}
          onClose={() => setOpenId(null)}
          onEdit={() => setEditing(editDraft(open))}
        />
      )}
      <EditSheet
        collection="meal"
        editing={editing}
        onClose={() => setEditing(null)}
        fields={recipeFields}
        title={editing?.new ? 'Add a recipe' : 'Edit recipe'}
        toRecord={({ ingredientsText: t, ...d }) => ({ ...d, servings: Number(d.servings) || '', protein: Number(d.protein) || '', ingredients: parseIngredients(t) })}
        onAdded={(rec) => setOpenId(rec.id)}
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
      <Library weekStart={weekStart} />
    </div>
  );
}
