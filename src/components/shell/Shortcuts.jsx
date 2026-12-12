import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../ui/Modal.jsx';
import { useUi } from './uiStore.js';
import { lockVault, useVault } from '../../store/vault.js';
import { toast } from '../ui/toastStore.js';
import { SHORTCUT_GROUPS, shortcutFor, isTyping } from '../../lib/shortcuts.js';

function Key({ children }) {
  return <kbd className="inline-flex min-w-7 items-center justify-center rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-body text-xs font-semibold text-ink">{children}</kbd>;
}

/** The "?" panel: every shortcut, drawn from the same list the keys use. */
export function ShortcutsHelp() {
  const open = useUi((s) => s.shortcuts);
  const close = useUi((s) => s.close);
  return (
    <Modal open={open} onClose={() => close('shortcuts')} title="Keyboard shortcuts" wide>
      <p className="mb-3 text-sm text-muted">Single keys rest while you're typing, so they never get in the way of your words.</p>
      <div className="grid gap-5 md:grid-cols-2">
        {SHORTCUT_GROUPS.map((g) => (
          <section key={g.title}>
            <h3 className="mb-2 font-semibold">{g.title}</h3>
            <ul className="flex flex-col gap-1.5 text-sm">
              {g.items.map((it) => (
                <li key={it.label} className="flex items-center gap-3">
                  <span className="flex shrink-0 gap-1">
                    {it.keys.map((k) => (
                      <Key key={k}>{k}</Key>
                    ))}
                  </span>
                  <span>{it.label}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}

/** Listens for the single-key shortcuts everywhere in the app. */
export default function Shortcuts() {
  const navigate = useNavigate();
  const pendingG = useRef(0);
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || isTyping(e.target)) return;
      const ui = useUi.getState();
      const overlay = ui.palette || ui.capture || ui.calm || ui.shutdown || ui.backup || ui.shortcuts || document.querySelector('[aria-modal="true"]');
      const g = pendingG.current && Date.now() - pendingG.current < 1500;
      const hit = shortcutFor(e, g);
      pendingG.current = 0;
      if (!hit || hit.action === 'cancel') return;
      if (overlay && hit.action !== 'help') return;
      e.preventDefault();
      switch (hit.action) {
        case 'help':
          return ui.shortcuts ? ui.close('shortcuts') : ui.open('shortcuts');
        case 'g':
          pendingG.current = Date.now();
          return undefined;
        case 'palette':
          return ui.open('palette');
        case 'capture':
          return ui.open('capture', 'task');
        case 'calm':
          return ui.open('calm');
        case 'lock':
          if (useVault.getState().status === 'unlocked') {
            lockVault();
            toast({ message: 'Private Journal locked.' });
          }
          return undefined;
        case 'go':
          navigate(hit.to);
          if (hit.focus) setTimeout(() => document.getElementById(hit.focus)?.focus(), 80);
          return undefined;
        default:
          return undefined;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);
  return <ShortcutsHelp />;
}
