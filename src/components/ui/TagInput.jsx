import { useId, useState } from 'react';
import { inputClass } from './Field.jsx';
import { Icon } from './RoomIcon.jsx';

/** Tidy a tag: trimmed, single spaces, no leading "#". */
export const cleanTag = (t) => String(t || '').replace(/^#+/, '').replace(/\s+/g, ' ').trim();

/** Adds tags without repeats (case-insensitive), keeping the first spelling she used. */
export function mergeTags(list = [], more = []) {
  const out = [...list];
  for (const raw of more) {
    const t = cleanTag(raw);
    if (t && !out.some((x) => x.toLowerCase() === t.toLowerCase())) out.push(t);
  }
  return out;
}

/**
 * Free tags: type one and press Enter (or a comma) to add it, tap × to take it off.
 * Tags she has used before are offered as suggestions.
 */
export default function TagInput({ id, value = [], onChange, suggestions = [], label = 'Tags' }) {
  const [text, setText] = useState('');
  const listId = useId();
  const add = (raw) => {
    const parts = String(raw).split(',');
    const next = mergeTags(value, parts);
    if (next.length !== value.length) onChange(next);
    setText('');
  };
  const unused = suggestions.filter((s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()));
  return (
    <div className="flex flex-col gap-2">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1" aria-label={`${label} added`}>
          {value.map((t) => (
            <li key={t} className="flex items-center rounded-full bg-surface-2 pl-3 text-sm">
              {t}
              <button type="button" aria-label={`Remove the tag ${t}`} className="flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-line" onClick={() => onChange(value.filter((x) => x !== t))}>
                <Icon name="X" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          id={id}
          list={listId}
          className={`${inputClass} min-w-0 flex-1`}
          placeholder="Type a tag and press Enter"
          value={text}
          onChange={(e) => (e.target.value.includes(',') ? add(e.target.value) : setText(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add(text);
            }
          }}
          onBlur={() => text.trim() && add(text)}
        />
        <button type="button" className="min-h-11 rounded-full bg-surface-2 px-4 text-sm font-semibold hover:bg-line" onClick={() => add(text)} disabled={!text.trim()}>
          Add
        </button>
      </div>
      <datalist id={listId}>
        {unused.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      {unused.length > 0 && (
        <div className="flex flex-wrap gap-1" role="group" aria-label="Tags you've used before">
          {unused.slice(0, 12).map((s) => (
            <button key={s} type="button" className="min-h-11 rounded-full border border-line px-3 text-sm text-muted hover:bg-surface-2" onClick={() => add(s)}>
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
