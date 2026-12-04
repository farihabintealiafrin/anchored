import { useId } from 'react';

export function Field({ label, hint, children }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
      </label>
      {typeof children === 'function' ? children(id) : children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export const inputClass =
  'min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-ring';
