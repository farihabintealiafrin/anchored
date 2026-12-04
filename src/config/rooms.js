// Every room, its route, and where it sits in the navigation.
// `fixedTheme` means the room always uses that look, whatever the global theme.
export const ROOMS = [
  { id: 'home', path: '/', label: 'Home', icon: '🏠', group: 'main', phase: 9 },
  { id: 'today', path: '/today', label: 'Today', icon: '☀️', group: 'main', phase: 2 },
  { id: 'goals', path: '/goals', label: 'Goals & Habits', icon: '🎯', group: 'main', phase: 2 },
  { id: 'mind', path: '/mind', label: 'Mind & Learning', icon: '📚', group: 'growth', phase: 5 },
  { id: 'faith', path: '/faith', label: 'Faith', icon: '🕌', group: 'main', phase: 4 },
  { id: 'courage', path: '/courage', label: 'Courage & Clarity', icon: '🔥', group: 'growth', phase: 6, fixedTheme: 'crimson' },
  { id: 'body', path: '/body', label: 'Body, Home & Money', icon: '🌸', group: 'care', phase: 7 },
  { id: 'heart', path: '/heart', label: 'Heart', icon: '💌', group: 'care', phase: 8 },
  { id: 'private', path: '/private', label: 'Private Journal', icon: '🔐', group: 'care', phase: 8 },
  { id: 'settings', path: '/settings', label: 'Settings', icon: '⚙️', group: 'system', phase: 1 },
];

// The four shown in the phone's bottom bar; the rest live in "More".
export const MOBILE_PRIMARY = ['home', 'today', 'goals', 'faith'];

export function roomForPath(pathname) {
  if (!pathname || pathname === '/') return ROOMS[0];
  return ROOMS.find((r) => r.path !== '/' && pathname.startsWith(r.path)) || ROOMS[0];
}
