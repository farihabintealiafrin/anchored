import { House, Sun, Target, Moon, BookOpen, Flame, Leaf, Heart, Lock, Settings, Menu } from 'lucide-react';

// Thin line icons (1.5px stroke) that take the colour of the text around them.
const ICONS = { House, Sun, Target, Moon, BookOpen, Flame, Leaf, Heart, Lock, Settings, Menu };

export default function RoomIcon({ name, size = 18, className = '', strokeWidth = 1.5 }) {
  const Icon = ICONS[name] || House;
  return <Icon size={size} strokeWidth={strokeWidth} absoluteStrokeWidth aria-hidden="true" focusable="false" className={`shrink-0 ${className}`} />;
}

/** A room's page heading: the room's line icon and its name. */
export function RoomHeading({ icon, children }) {
  return (
    <h1 className="flex items-center gap-3 font-heading text-4xl text-[color:var(--shell-text)]">
      <RoomIcon name={icon} size={30} strokeWidth={1.5} className="text-[color:var(--shell-muted)]" />
      <span>{children}</span>
    </h1>
  );
}
