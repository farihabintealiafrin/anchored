// Anchored's keyboard shortcuts, in one list: the help panel (press ?) is drawn from this,
// so what it shows is always what works. Single keys never fire while she is typing.

export const GO_KEYS = [
  { key: 'h', label: 'Home', to: '/' },
  { key: 't', label: 'Today', to: '/today' },
  { key: 'd', label: 'Calendar', to: '/calendar' },
  { key: 'o', label: 'Goals & Habits', to: '/goals' },
  { key: 'f', label: 'Faith', to: '/faith' },
  { key: 'm', label: 'Mind & Learning', to: '/mind' },
  { key: 'n', label: 'News', to: '/mind/news' },
  { key: 'c', label: 'Courage & Clarity', to: '/courage' },
  { key: 'b', label: 'Body, Home & Money', to: '/body' },
  { key: 'e', label: 'Heart (letters)', to: '/heart' },
  { key: 'r', label: 'Reflections', to: '/heart/reflections' },
  { key: 'a', label: 'All my writing', to: '/heart/archive' },
  { key: 'p', label: 'Private Journal', to: '/private' },
  { key: 's', label: 'Settings', to: '/settings' },
];

export const SHORTCUT_GROUPS = [
  {
    title: 'Anywhere',
    items: [
      { keys: ['?'], label: 'Show these shortcuts' },
      { keys: ['Ctrl', 'K'], label: 'Search and commands (⌘ K on a Mac)' },
      { keys: ['/'], label: 'Search and commands' },
      { keys: ['N'], label: 'Quick add: a task, a thought, a habit…' },
      { keys: ['W'], label: 'Write a reflection or a rambling' },
      { keys: ['L'], label: 'New letter' },
      { keys: ['S'], label: 'Open the Calm Sanctuary' },
      { keys: ['Shift', 'L'], label: 'Lock the Private Journal now' },
      { keys: ['Esc'], label: 'Close what is open' },
    ],
  },
  {
    title: 'Go to (press G, then the letter)',
    items: GO_KEYS.map((g) => ({ keys: ['G', g.key.toUpperCase()], label: g.label })),
  },
  {
    title: 'While writing',
    items: [
      { keys: ['Ctrl', 'B'], label: 'Bold' },
      { keys: ['Ctrl', 'I'], label: 'Italic' },
      { keys: ['Ctrl', 'U'], label: 'Underline' },
      { keys: ['Ctrl', 'Z'], label: 'Undo' },
    ],
  },
  {
    title: 'Reading and the Sanctuary',
    items: [
      { keys: ['←', '→'], label: 'Previous and next (reading mode, Sanctuary sections)' },
    ],
  },
];

/** True when a key press belongs to a text field, so single-key shortcuts stay out of the way. */
export function isTyping(target) {
  if (!target || typeof target !== 'object') return false;
  const tag = String(target.tagName || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!target.isContentEditable || target.getAttribute?.('contenteditable') === 'true';
}

/**
 * What a key press means, or null. `pendingG` is true right after she pressed G.
 * Returns { action, to? }.
 */
export function shortcutFor(e, pendingG = false) {
  if (e.metaKey || e.ctrlKey || e.altKey) return null;
  const k = String(e.key || '');
  if (pendingG) {
    const go = GO_KEYS.find((g) => g.key === k.toLowerCase());
    return go ? { action: 'go', to: go.to } : { action: 'cancel' };
  }
  if (k === '?') return { action: 'help' };
  if (k === '/') return { action: 'palette' };
  if (k === 'L' && e.shiftKey) return { action: 'lock' };
  if (e.shiftKey) return null;
  switch (k.toLowerCase()) {
    case 'g':
      return { action: 'g' };
    case 'n':
      return { action: 'capture' };
    case 'w':
      return { action: 'go', to: '/heart/reflections', focus: 'ref-body' };
    case 'l':
      return { action: 'go', to: '/heart?new=letter' };
    case 's':
      return { action: 'calm' };
    default:
      return null;
  }
}
