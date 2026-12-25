import { useEffect, useRef } from 'react';
import { Icon } from './RoomIcon.jsx';
import Portal from './Portal.jsx';

// Open dialogs, oldest first: only the top one listens to the keyboard.
const stack = [];

/** Keeps the page behind still while any dialog is open. */
function lockPage() {
  const root = document.documentElement;
  const bar = window.innerWidth - root.clientWidth;
  root.style.overflow = stack.length ? 'hidden' : '';
  root.style.paddingRight = stack.length && bar > 0 && bar < 40 ? `${bar}px` : stack.length ? root.style.paddingRight : '';
}

/**
 * Accessible dialog. `variant="sheet"` slides up from the bottom on phones.
 * `variant="drawer"` is a side drawer on wider screens (a sheet on phones).
 * Escape closes it; focus moves inside and returns afterwards.
 */
export default function Modal({ open, onClose, title, children, variant = 'center', wide = false }) {
  const ref = useRef(null);
  const layer = useRef(null);
  // Kept in a ref: a new onClose on each render must not move her cursor while she types.
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    const me = {};
    stack.push(me);
    lockPage();
    const prev = document.activeElement;
    const el = ref.current;
    (el?.querySelector('[autofocus], input:not([type=hidden]), textarea, select') || el?.querySelector('button, [href]'))?.focus(); // the first field, not the Close button
    const onKey = (e) => {
      if (stack.at(-1) !== me) return;
      if (e.key === 'Escape') close.current?.();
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
    // On a phone or iPad the on-screen keyboard covers the page: fit the dialog above it.
    const vv = window.visualViewport;
    const fit = () => {
      const box = layer.current;
      if (!box) return;
      const keyboard = Math.abs(vv.scale - 1) < 0.01 && window.innerHeight - vv.height > 80;
      box.style.top = keyboard ? `${vv.offsetTop}px` : '';
      box.style.height = keyboard ? `${vv.height}px` : '';
      box.style.bottom = keyboard ? 'auto' : '';
    };
    vv?.addEventListener('resize', fit);
    vv?.addEventListener('scroll', fit);
    return () => {
      stack.splice(stack.indexOf(me), 1);
      lockPage();
      vv?.removeEventListener('resize', fit);
      vv?.removeEventListener('scroll', fit);
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  const drawer = variant === 'drawer';
  const sheet = variant === 'sheet' || drawer;
  return (
    <Portal>
      <div
        ref={layer}
        className={`fixed inset-0 z-50 flex ${drawer ? 'items-end justify-center md:items-stretch md:justify-end md:p-0' : `${sheet ? 'items-end md:items-center' : 'items-center'} justify-center md:p-6`} bg-black/40 p-0`}
        onClick={onClose}
      >
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={(e) => e.stopPropagation()}
          className={`anim-rise max-h-[92%] w-full overflow-y-auto overscroll-contain border border-line bg-surface p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-ink shadow-xl ${
            drawer ? 'rounded-t-soft md:h-full md:max-h-none md:max-w-xl md:rounded-none md:border-y-0 md:border-r-0' : sheet ? 'rounded-t-soft md:rounded-soft' : 'm-4 rounded-soft'
          } ${drawer ? '' : wide ? 'md:max-w-3xl' : 'md:max-w-lg'}`}
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 className="font-heading text-2xl">{title}</h2>
            <button className="min-h-11 min-w-11 shrink-0 rounded-full text-muted hover:bg-surface-2" onClick={onClose} aria-label="Close">
              <Icon name="X" size={18} />
            </button>
          </div>
          {children}
        </div>
      </div>
    </Portal>
  );
}
