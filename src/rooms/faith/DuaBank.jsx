import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Card from '../../components/ui/Card.jsx';
import Fold from '../../components/ui/Fold.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { ItemForm, blank } from '../../components/calm/CalmLibrary.jsx';
import { useList } from '../../store/hooks.js';
import { useStore } from '../../store/index.js';
import { duaOfTheDay } from '../../data/seed/duas.js';
import { SectionTitle, Arabic, Verify, chipClass } from './shared.jsx';

// The same `dua` list the Calm Sanctuary shuffles: one bank, edited from either place.

const FILTERS = [
  ['all', 'All'],
  ['fav', 'Favourites'],
  ['dua', "Du'as"],
  ['dhikr', 'Dhikr'],
  ['mine', 'Mine'],
];

function DuaCard({ d, onEdit, big = false }) {
  const s = useStore.getState;
  return (
    <article className={`flex flex-col gap-1 rounded-2xl ${big ? '' : 'bg-surface-2 p-4'}`} id={d.seedKey ? `dua-${d.seedKey}` : undefined}>
      <Arabic className={big ? 'text-3xl' : d.long ? 'text-xl' : 'text-2xl'}>{d.arabic}</Arabic>
      {d.transliteration && <p className="text-sm italic">{d.transliteration}</p>}
      {d.meaning && <p className={big ? 'text-base' : 'text-sm'}>{d.meaning}</p>}
      <Verify source={d.source} />
      {!big && (
        <div className="mt-1 flex gap-1">
          <button
            type="button"
            aria-pressed={!!d.favourite}
            aria-label={d.favourite ? 'Remove from favourites' : 'Add to favourites'}
            onClick={() => s().update('dua', d.id, { favourite: !d.favourite })}
            className={`flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-line ${d.favourite ? 'text-accent' : 'text-muted'}`}
          >
            <Icon name="Heart" size={18} className={d.favourite ? '[&_path]:fill-current' : ''} />
          </button>
          <button type="button" aria-label="Edit this du'a" onClick={onEdit} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-ink hover:bg-line">
            <Icon name="Pencil" size={16} />
          </button>
          <button
            type="button"
            aria-label="Remove this du'a"
            onClick={() => s().remove('dua', d.id, { label: "Du'a removed" })}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted hover:bg-line"
          >
            <Icon name="X" size={16} />
          </button>
        </div>
      )}
    </article>
  );
}

export function DuaOfTheDayCard() {
  const bank = useList('dua', 'order').filter((d) => !d.long);
  const d = duaOfTheDay(new Date(), bank);
  return (
    <Card>
      <SectionTitle icon="HandHeart">Du'a of the day</SectionTitle>
      {d ? <DuaCard d={d} big /> : <p className="text-sm text-muted">Your du'a bank is empty. Want to add one that comforts you?</p>}
    </Card>
  );
}

export default function DuaBank() {
  const list = useList('dua', 'order');
  const [params] = useSearchParams();
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState(params.get('q') || '');
  const [editing, setEditing] = useState(null);
  const s = useStore.getState;

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return list.filter((d) => {
      if (filter === 'fav' && !d.favourite) return false;
      if (filter === 'dua' && d.kind === 'dhikr') return false;
      if (filter === 'dhikr' && d.kind !== 'dhikr') return false;
      if (filter === 'mine' && d.seeded) return false;
      return !needle || [d.transliteration, d.meaning, d.source].join(' ').toLowerCase().includes(needle);
    });
  }, [list, filter, q]);

  function save(draft) {
    if (editing === 'new') s().add('dua', { ...draft, order: -Date.now(), favourite: false, verify: true });
    else s().update('dua', editing, draft);
    setEditing(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <DuaOfTheDayCard />
      <Fold
        name="faith-dua-bank"
        icon="BookOpen"
        title="Du'a bank"
        defaultOpen={!!params.get('q')}
        forceOpen={!!params.get('q')}
        sub="The same bank the Calm Sanctuary uses. Favourites here are favourites there too."
        summary={`${list.length} du'as and dhikr, ${list.filter((d) => d.favourite).length} of them favourites. Tap to open.`}
      >
        <div className="flex flex-col gap-3">
        <div className="-mx-1 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Show">
          {FILTERS.map(([k, l]) => (
            <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={chipClass(filter === k)}>
              {l}
            </button>
          ))}
        </div>
        <input className={inputClass} placeholder="Search by meaning, words or source" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search du'as" />
        {editing === 'new' ? (
          <ItemForm kind="dua" initial={blank('dua')} onSave={save} onCancel={() => setEditing(null)} />
        ) : (
          <Button variant="soft" className="w-fit" onClick={() => setEditing('new')}>
            <Icon name="Plus" size={16} /> Add your own du'a
          </Button>
        )}
        {!shown.length && <p className="text-sm text-muted">{filter === 'fav' ? 'No favourites yet. Tap the heart on one that speaks to you.' : 'Nothing here yet. Want to write one small thing?'}</p>}
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((d) => (
            <li key={d.id} className={d.long ? 'md:col-span-2' : ''}>
              {editing === d.id ? <ItemForm kind="dua" initial={d} onSave={save} onCancel={() => setEditing(null)} /> : <DuaCard d={d} onEdit={() => setEditing(d.id)} />}
            </li>
          ))}
        </ul>
        </div>
      </Fold>
    </div>
  );
}
