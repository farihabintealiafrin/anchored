import { useId, useState } from 'react';
import Button from './Button.jsx';
import { inputClass } from './Field.jsx';
import ImageAttach from './ImageAttach.jsx';
import TagInput from './TagInput.jsx';
import RichEditor from './RichEditor.jsx';

/**
 * A simple form drawn from a list of fields, so every editable card in a room looks and
 * behaves the same. Field: { key, label, type, options, hint, wide, placeholder, step }.
 * Number fields accept decimals (step "any") unless a field sets its own step.
 * Types: text, url, textarea, date, number, select, checkbox, tags (options to toggle), tagInput (free tags,
 * with `suggestions`), images (attach pictures), richtext (formatted writing: saves `body` as plain words
 * and `rich` as its formatting; the field's key must be 'body').
 */
export default function RecordForm({ fields, initial, onSave, onCancel, saveLabel = 'Save', onRemove, removeLabel = 'Remove' }) {
  const [d, setD] = useState(initial);
  const base = useId();
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }));

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(d);
      }}
    >
      {fields.map((f) => {
        const id = `${base}-${f.key}`;
        const wide = f.wide || f.type === 'textarea' || f.type === 'tags' || f.type === 'tagInput';
        const v = d[f.key] ?? '';
        if (f.type === 'images') {
          return (
            <div key={f.key} className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-sm font-semibold">{f.label}</span>
              <ImageAttach id={id} images={d[f.key] || []} onChange={(list) => set(f.key, list)} />
            </div>
          );
        }
        if (f.type === 'richtext') {
          return (
            <div key={f.key} className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-sm font-semibold" id={`${id}-label`}>
                {f.label}
              </span>
              <RichEditor id={id} label={f.label} value={{ body: d.body, rich: d.rich }} onChange={({ body, rich }) => setD((x) => ({ ...x, body, rich }))} minHeight={f.minHeight || '12rem'} />
            </div>
          );
        }
        if (f.type === 'checkbox') {
          return (
            <label key={f.key} htmlFor={id} className={`flex min-h-11 items-center gap-2 text-sm font-semibold ${wide ? 'sm:col-span-2' : ''}`}>
              <input id={id} type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!d[f.key]} onChange={(e) => set(f.key, e.target.checked)} />
              {f.label}
            </label>
          );
        }
        return (
          <div key={f.key} className={`flex flex-col gap-1 ${wide ? 'sm:col-span-2' : ''}`}>
            <label htmlFor={id} className="text-sm font-semibold">
              {f.label}
            </label>
            {f.type === 'textarea' ? (
              <textarea id={id} rows={f.rows || 3} className={inputClass} value={v} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} />
            ) : f.type === 'select' ? (
              <select id={id} className={inputClass} value={v} onChange={(e) => set(f.key, e.target.value)}>
                {f.options.map((o) => {
                  const [val, lab] = typeof o === 'object' ? [o.value, o.label] : [o, o || '—'];
                  return (
                    <option key={val} value={val}>
                      {lab}
                    </option>
                  );
                })}
              </select>
            ) : f.type === 'tagInput' ? (
              <TagInput id={id} label={f.label} value={d[f.key] || []} suggestions={f.suggestions || []} onChange={(list) => set(f.key, list)} />
            ) : f.type === 'tags' ? (
              <div id={id} role="group" aria-label={f.label} className="flex flex-wrap gap-1">
                {f.options.map((o) => {
                  const on = (d[f.key] || []).includes(o);
                  return (
                    <button
                      key={o}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set(f.key, on ? (d[f.key] || []).filter((x) => x !== o) : [...(d[f.key] || []), o])}
                      className={`min-h-11 rounded-full px-3 text-sm ${on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink hover:bg-line'}`}
                    >
                      {o}
                    </button>
                  );
                })}
              </div>
            ) : (
              <input
                id={id}
                type={f.type === 'url' ? 'url' : f.type || 'text'}
                inputMode={f.type === 'number' ? 'decimal' : undefined}
                step={f.type === 'number' ? f.step || 'any' : undefined}
                className={inputClass}
                value={v}
                placeholder={f.placeholder}
                onChange={(e) => set(f.key, e.target.value)}
              />
            )}
            {f.hint && <p className="text-xs text-muted">{f.hint}</p>}
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button type="submit">{saveLabel}</Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        {onRemove && (
          <Button variant="quiet" className="ml-auto" onClick={onRemove}>
            {removeLabel}
          </Button>
        )}
      </div>
    </form>
  );
}
