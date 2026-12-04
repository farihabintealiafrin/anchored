import { useEffect, useRef } from 'react';
import { Icon } from './RoomIcon.jsx';

/**
 * Accessible dialog. `variant="sheet"` slides up from the bottom on phones.
 * Escape closes it; focus moves inside and returns afterwards.
 */
export default function Modal({ open, onClose, title, children, variant = 'center', wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    const el = ref.current;
    (el?.querySelector('[autofocus], input:not([type=hidden]), textarea, select') || el?.querySelector('button, [href]'))?.focus(); // the first field, not the Close button
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
      if (e.key === 'Tab' && el) {
        const f = [...el.querySelectorAll('input, textarea, select, button, [href], [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  const sheet = variant === 'sheet';
  return (
    <div className={`fixed inset-0 z-50 flex ${sheet ? 'items-end md:items-center' : 'items-center'} justify-center bg-black/40 p-0 md:p-6`} onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`anim-rise max-h-[90vh] w-full overflow-y-auto border border-line bg-surface p-6 text-ink shadow-xl ${
          sheet ? 'rounded-t-soft md:rounded-soft' : 'm-4 rounded-soft'
        } ${wide ? 'md:max-w-3xl' : 'md:max-w-lg'}`}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-heading text-2xl">{title}</h2>
          <button className="min-h-11 min-w-11 rounded-full text-muted hover:bg-surface-2" onClick={onClose} aria-label="Close">
            <Icon name="X" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
