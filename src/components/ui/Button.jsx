const styles = {
  primary: 'bg-accent text-accent-ink hover:opacity-90',
  soft: 'bg-surface-2 text-ink hover:bg-line',
  ghost: 'bg-transparent text-ink hover:bg-surface-2',
  quiet: 'bg-transparent text-muted underline underline-offset-4 hover:text-ink px-1',
};

export default function Button({ variant = 'primary', className = '', type = 'button', children, ...rest }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2 font-semibold transition duration-300 ease-gentle disabled:opacity-50 ${styles[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
