/** A checkbox on its own (its words sit elsewhere in the row), with a full-size area to tap. */
export default function Tick({ className = '', ...rest }) {
  return (
    <label className={`-mx-2 inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center ${className}`}>
      <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" {...rest} />
    </label>
  );
}
