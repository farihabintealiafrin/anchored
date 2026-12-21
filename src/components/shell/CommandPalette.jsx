import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Fuse from 'fuse.js';
import Modal from '../ui/Modal.jsx';
import { inputClass } from '../ui/Field.jsx';
import { ROOMS } from '../../config/rooms.js';
import RoomIcon from '../ui/RoomIcon.jsx';
import { THEMES } from '../../themes/themes.js';
import { useUi } from './uiStore.js';
import { useStore } from '../../store/index.js';
import { useHotkey } from '../../hooks/useHotkey.js';
import { toast } from '../ui/toastStore.js';
import { useFocus } from './focusStore.js';
import { searchIndex } from '../../store/selectors/search.js';
import { useToday } from '../../store/useDerived.js';

/**
 * ⌘/Ctrl-K: jump to a room, add a task, log a habit, start a focus timer, and more.
 * Typing two or more letters also searches her rooms (never the Private Journal).
 */
export default function CommandPalette() {
  const { palette, open, close } = useUi();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const toggle = useCallback(() => (useUi.getState().palette ? close('palette') : open('palette')), [open, close]);
  useHotkey('k', toggle);
  const today = useToday();

  const commands = useMemo(
    () => [
      ...ROOMS.map((r) => ({ id: `go-${r.id}`, label: `Go to ${r.label}`, roomIcon: r.icon, run: () => navigate(r.path) })),
      { id: 'task', label: 'Add a task', icon: 'PencilLine', run: () => open('capture', 'task') },
      { id: 'parking', label: 'Park a thought', icon: 'SquareParking', run: () => open('capture', 'parking') },
      { id: 'rambling', label: 'Quick rambling', icon: 'Feather', run: () => open('capture', 'rambling') },
      { id: 'research', label: 'Drop a research idea', icon: 'Lightbulb', run: () => open('capture', 'research') },
      { id: 'rejection', label: 'Log a rejection in Dare & Do', icon: 'Award', run: () => open('capture', 'rejection') },
      { id: 'mentorNote', label: 'Add a mentor note', icon: 'MessageCircle', run: () => open('capture', 'mentorNote') },
      { id: 'lowBattery', label: 'Low-Battery mode for today (on/off)', icon: 'BatteryLow', run: () => { const k = today; const d = Object.values(useStore.getState().collections.dayLog || {}).find((x) => x.date === k && !x.deletedAt); useStore.getState().upsertKeyed('dayLog', k, { date: k, lowBattery: !d?.lowBattery }); } },
      { id: 'habit', label: 'Log a habit', icon: 'SquareCheck', run: () => open('capture', 'habit') },
      { id: 'focus', label: 'Start a focus timer (25 min)', icon: 'Hourglass', run: () => (useFocus.getState().running ? toast({ message: 'A timer is already running.' }) : useFocus.getState().start({ minutes: 25 })) },
      { id: 'review', label: 'Weekly review', icon: 'Leaf', run: () => navigate('/goals/reviews') },
      { id: 'deep', label: 'Habit deep dive', icon: 'TrendingUp', run: () => navigate('/goals/deep-dive') },
      { id: 'calm', label: 'Open the Calm Sanctuary', icon: 'Sprout', run: () => open('calm') },
      { id: 'shutdown', label: 'Shutdown ritual (clock out)', icon: 'Sunset', run: () => open('shutdown') },
      { id: 'news', label: "Today's news", icon: 'Newspaper', run: () => navigate('/mind/news') },
      { id: 'reminders', label: 'Reminders', icon: 'Bell', run: () => navigate('/settings?section=reminders') },
      { id: 'install', label: 'Install Anchored as an app', icon: 'MonitorDown', run: () => navigate('/settings?section=install') },
      { id: 'backup', label: 'Back up my data', icon: 'Save', run: () => open('backup') },
      { id: 'shortcuts', label: 'Keyboard shortcuts', icon: 'Keyboard', run: () => open('shortcuts') },
      { id: 'about', label: 'About this page', icon: 'CircleHelp', run: () => open('pageHelp') },
      { id: 'guide', label: 'Guide: what each part of Anchored is for', icon: 'Compass', run: () => navigate('/settings/guide') },
      { id: 'writing', label: 'All my writing', icon: 'Library', run: () => navigate('/heart/archive') },
      { id: 'write', label: 'Write a reflection or rambling', icon: 'PencilLine', run: () => navigate('/heart/reflections') },
      ...Object.entries(THEMES).map(([id, t]) => ({
        id: `theme-${id}`,
        label: `Theme: ${t.label}`,
        icon: 'Palette',
        run: () => useStore.getState().setSingleton('settings', { defaultTheme: id }),
      })),
    ],
    [navigate, open, today]
  );

  const fuse = useMemo(() => new Fuse(commands, { keys: ['label'], threshold: 0.4 }), [commands]);
  const results = q.trim() ? fuse.search(q).map((r) => r.item) : commands.slice(0, 12);

  // Her records are indexed only while the palette is open, so typing elsewhere stays light.
  const collections = useStore((s) => (palette ? s.collections : null));
  const recordFuse = useMemo(
    () => (collections ? new Fuse(searchIndex(collections, today), { keys: [{ name: 'title', weight: 2 }, 'body', 'kind'], threshold: 0.35, ignoreLocation: true, minMatchCharLength: 2 }) : null),
    [collections, today]
  );
  const found = recordFuse && q.trim().length >= 2 ? recordFuse.search(q.trim(), { limit: 8 }).map((r) => r.item) : [];
  const looksLikeTask = q.trim().length > 2 && !results.length && !found.length;

  function choose(cmd) {
    close('palette');
    setQ('');
    cmd.run();
  }

  function onSubmit(e) {
    e.preventDefault();
    if (results[0]) return choose(results[0]);
    if (found[0]) return choose({ run: () => navigate(found[0].to) });
    if (looksLikeTask) {
      useStore.getState().add('task', { title: q.trim(), list: 'today', done: false });
      toast({ message: 'Added to today. One thing at a time.' });
      close('palette');
      setQ('');
    }
  }

  return (
    <Modal open={palette} onClose={() => close('palette')} title="Where to?">
      <form onSubmit={onSubmit}>
        <input
          className={inputClass}
          placeholder="Type a room, an action, a note to find, or a new task…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search rooms, actions and your notes"
        />
      </form>
      <ul className="mt-3 flex flex-col gap-1" role="listbox" aria-label="Results">
        {results.map((c) => (
          <li key={c.id}>
            <button onClick={() => choose(c)} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left hover:bg-surface-2">
              <RoomIcon name={c.roomIcon || c.icon} className="text-accent" />
              {c.label}
            </button>
          </li>
        ))}
        {found.length > 0 && (
          <li className="mt-2 px-3 text-xs uppercase tracking-widest text-muted" aria-hidden="true">
            From your rooms
          </li>
        )}
        {found.map((f) => (
          <li key={f.id}>
            <button onClick={() => choose({ run: () => navigate(f.to) })} className="flex min-h-11 w-full items-start gap-3 rounded-xl px-3 py-2 text-left hover:bg-surface-2">
              <RoomIcon name={f.icon} className="mt-0.5 shrink-0 text-accent" />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{f.title}</span>
                <span className="block truncate text-xs text-muted">
                  {f.kind}
                  {f.snippet ? ` · ${f.snippet}` : ''}
                </span>
              </span>
            </button>
          </li>
        ))}
        {looksLikeTask && <li className="px-3 py-2 text-sm text-muted">Press Enter to add “{q.trim()}” as a task for today.</li>}
      </ul>
      <p className="mt-3 hidden text-xs text-muted md:block">Tip: press ? any time to see every keyboard shortcut.</p>
    </Modal>
  );
}
