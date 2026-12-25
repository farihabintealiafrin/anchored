import { useToasts, dismissToast } from './toastStore.js';

export default function Toasts() {
  const items = useToasts((s) => s.items);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className="anim-rise pointer-events-auto flex max-w-md items-center gap-3 rounded-soft border border-line bg-surface px-4 py-3 text-ink shadow-lg">
          <span className="text-sm">{t.message}</span>
          {t.action && (
            <button
              className="min-h-11 rounded-full px-3 font-semibold text-accent hover:bg-surface-2"
              onClick={() => {
                t.action.run();
                dismissToast(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
          <button className="min-h-11 min-w-11 text-muted" aria-label="Dismiss" onClick={() => dismissToast(t.id)}>
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
