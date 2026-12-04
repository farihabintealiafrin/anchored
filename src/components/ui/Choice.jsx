// A row of tap-only options (mood, energy, quadrant…). Keyboard and screen-reader friendly.
export default function Choice({ label, options, value, onChange, size = 'md' }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-1">
        {options.map((o) => {
          const v = typeof o === 'object' ? o.value : o;
          const text = typeof o === 'object' ? o.label : o;
          const on = value === v;
          return (
            <button
              key={String(v)}
              type="button"
              aria-pressed={on}
              aria-label={typeof o === 'object' && o.name ? o.name : undefined}
              onClick={() => onChange(on ? null : v)}
              className={`${size === 'sm' ? 'min-h-11 px-3 text-sm' : 'min-h-11 min-w-11 px-3'} flex items-center justify-center rounded-full transition ${on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink hover:bg-line'}`}
            >
              {text}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
