export default function Pill({ children, className = '' }) {
  return (
    <span className={`inline-flex items-center rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-muted ${className}`}>
      {children}
    </span>
  );
}
