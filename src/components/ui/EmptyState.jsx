export default function EmptyState({ title = 'Nothing here yet.', body = 'Want to write one small thing?', children }) {
  return (
    <div className="rounded-soft border border-dashed border-line p-8 text-center text-muted">
      <p className="font-heading text-2xl text-ink">{title}</p>
      <p className="mt-2">{body}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
