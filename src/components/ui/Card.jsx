export default function Card({ as: Tag = 'section', className = '', children, ...rest }) {
  return (
    <Tag className={`min-w-0 rounded-soft border border-line bg-surface text-ink p-5 shadow-sm ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
