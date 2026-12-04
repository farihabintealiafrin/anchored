import { useMemo, useState } from 'react';
import { useStore } from '../../store/index.js';
import { useList } from '../../store/hooks.js';
import { inputClass } from '../ui/Field.jsx';
import Button from '../ui/Button.jsx';
import { Icon } from '../ui/RoomIcon.jsx';

const KINDS = {
  quote: {
    label: 'Quotes',
    one: 'quote',
    fields: [
      ['text', 'The words', 'textarea'],
      ['author', 'Who said it (or leave blank)', 'text'],
      ['topic', 'Topic (patience, courage, rest…)', 'text'],
    ],
    title: (r) => r.text,
    sub: (r) => [r.author, r.topic].filter(Boolean).join(' · '),
  },
  dua: {
    label: "Du'as & dhikr",
    one: "du'a",
    fields: [
      ['arabic', 'Arabic', 'arabic'],
      ['transliteration', 'Transliteration', 'text'],
      ['meaning', 'Meaning', 'textarea'],
      ['source', 'Source (so you can check it)', 'text'],
      ['kind', 'Kind', 'kind'],
    ],
    title: (r) => r.meaning || r.transliteration,
    sub: (r) => [r.transliteration, r.source].filter(Boolean).join(' · '),
  },
  noteFromPastMe: {
    label: 'Notes from past me',
    one: 'note',
    fields: [
      ['text', 'A note to yourself, for a hard day', 'textarea'],
      ['showOn', 'Show it', 'showOn'],
    ],
    title: (r) => r.text,
    sub: (r) => (r.showOn?.length ? `Shows ${r.showOn.map((s) => (s === 'calm' ? 'in the Sanctuary' : 'on low-energy days')).join(' and ')}` : 'Shows anywhere'),
  },
};

export function blank(kind) {
  if (kind === 'dua') return { kind: 'dua', arabic: '', transliteration: '', meaning: '', source: '' };
  if (kind === 'noteFromPastMe') return { text: '', showOn: ['lowEnergy', 'calm'] };
  return { text: '', author: '', topic: '' };
}

export function ItemForm({ kind, initial, onSave, onCancel }) {
  const [draft, setDraft] = useState(initial);
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const main = kind === 'dua' ? draft.meaning || draft.arabic : draft.text;
  return (
    <form
      className="flex flex-col gap-3 rounded-2xl border border-line p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (String(main || '').trim()) onSave(draft);
      }}
    >
      {KINDS[kind].fields.map(([key, label, type]) => (
        <label key={key} className="flex flex-col gap-1 text-sm font-semibold">
          {label}
          {type === 'textarea' && <textarea className={`${inputClass} font-normal`} rows={3} value={draft[key] || ''} onChange={(e) => set(key, e.target.value)} />}
          {type === 'text' && <input className={`${inputClass} font-normal`} value={draft[key] || ''} onChange={(e) => set(key, e.target.value)} />}
          {type === 'arabic' && <input className={`${inputClass} font-arabic text-xl`} lang="ar" dir="rtl" value={draft[key] || ''} onChange={(e) => set(key, e.target.value)} />}
          {type === 'kind' && (
            <select className={`${inputClass} font-normal`} value={draft.kind || 'dua'} onChange={(e) => set('kind', e.target.value)}>
              <option value="dua">Du'a</option>
              <option value="dhikr">Dhikr</option>
            </select>
          )}
          {type === 'showOn' && (
            <span className="flex flex-wrap gap-4 font-normal">
              {[
                ['calm', 'In the Sanctuary'],
                ['lowEnergy', 'On low-energy days'],
              ].map(([v, l]) => (
                <span key={v} className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-[var(--accent)]"
                    checked={(draft.showOn || []).includes(v)}
                    onChange={(e) => set('showOn', e.target.checked ? [...(draft.showOn || []), v] : (draft.showOn || []).filter((x) => x !== v))}
                    aria-label={l}
                  />
                  {l}
                </span>
              ))}
            </span>
          )}
        </label>
      ))}
      <div className="flex gap-2">
        <Button type="submit">Save</Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** Add, edit and remove her own quotes, du'as and Notes from past me. Seeds can be edited or removed too. */
export default function CalmLibrary({ initialKind = 'quote' }) {
  const [kind, setKind] = useState(initialKind);
  const [editing, setEditing] = useState(null); // id or 'new'
  const [q, setQ] = useState('');
  const list = useList(kind, 'order');
  const conf = KINDS[kind];
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const mine = [...list].sort((a, b) => (a.seeded === b.seeded ? 0 : a.seeded ? 1 : -1));
    return needle ? mine.filter((r) => JSON.stringify([r.text, r.author, r.meaning, r.transliteration, r.topic]).toLowerCase().includes(needle)) : mine;
  }, [list, q]);
  const s = useStore.getState;

  function save(draft) {
    if (editing === 'new') s().add(kind, { ...draft, order: -Date.now(), favourite: false, verify: kind === 'dua' ? true : draft.verify });
    else s().update(kind, editing, draft);
    setEditing(null);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1" role="tablist" aria-label="What to edit">
        {Object.entries(KINDS).map(([k, c]) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={kind === k}
            onClick={() => (setKind(k), setEditing(null), setQ(''))}
            className={`min-h-11 rounded-full px-4 text-sm ${kind === k ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink'}`}
          >
            {c.label}
          </button>
        ))}
      </div>
      {editing === 'new' ? (
        <ItemForm kind={kind} initial={blank(kind)} onSave={save} onCancel={() => setEditing(null)} />
      ) : (
        <Button variant="soft" className="w-fit" onClick={() => setEditing('new')}>
          + Add your own {conf.one}
        </Button>
      )}
      {list.length > 6 && <input className={inputClass} placeholder={`Search ${conf.label.toLowerCase()}`} value={q} onChange={(e) => setQ(e.target.value)} aria-label={`Search ${conf.label}`} />}
      {!list.length && <p className="text-sm text-muted">Nothing here yet. Want to write one small thing?</p>}
      <ul className="flex max-h-[28rem] flex-col gap-2 overflow-y-auto pr-1">
        {shown.map((r) =>
          editing === r.id ? (
            <li key={r.id}>
              <ItemForm kind={kind} initial={r} onSave={save} onCancel={() => setEditing(null)} />
            </li>
          ) : (
            <li key={r.id} className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3">
              <div className="min-w-0 flex-1">
                {kind === 'dua' && r.arabic && (
                  <p className="font-arabic text-lg" lang="ar" dir="rtl">
                    {r.arabic}
                  </p>
                )}
                <p className="line-clamp-3 text-sm">
                  {r.favourite && <Icon name="Heart" size={14} className="mr-1 align-[-2px] text-accent" />}
                  {conf.title(r)}
                </p>
                <p className="text-xs text-muted">
                  {conf.sub(r)}
                  {!r.seeded && ' · yours'}
                </p>
              </div>
              <button type="button" className="min-h-11 min-w-11 rounded-full text-sm text-ink hover:bg-line" onClick={() => setEditing(r.id)} aria-label={`Edit ${conf.one}`}>
                <Icon name="Pencil" size={16} />
              </button>
              <button
                type="button"
                className="min-h-11 min-w-11 rounded-full text-sm text-muted hover:bg-line"
                onClick={() => s().remove(kind, r.id, { label: `${conf.one[0].toUpperCase()}${conf.one.slice(1)} removed` })}
                aria-label={`Remove ${conf.one}`}
              >
                <Icon name="X" size={16} />
              </button>
            </li>
          )
        )}
      </ul>
    </div>
  );
}
