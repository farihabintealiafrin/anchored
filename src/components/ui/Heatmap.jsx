// GitHub-style heatmap in plain SVG. Full = deep shade, floor = soft shade,
// rest and excused days are calm grey, never shown as a miss.
import { fromKey } from '../../lib/days.js';

const FILL = {
  full: 'var(--heat-full, var(--accent))',
  floor: 'var(--heat-floor, color-mix(in srgb, var(--accent) 45%, var(--surface)))',
  none: 'var(--surface-2)',
  rest: 'color-mix(in srgb, var(--surface-2) 60%, var(--surface))',
  excused: 'color-mix(in srgb, var(--accent-2) 25%, var(--surface))',
};
const WORD = { full: 'done', floor: 'floor version, counts as done', none: 'not logged', rest: 'rest day', excused: 'excused, no streak effect' };

export default function Heatmap({ levels, color, label = 'Heatmap' }) {
  const dates = Object.keys(levels).sort();
  if (!dates.length) return null;
  const size = 12;
  const gap = 3;
  const firstDow = (fromKey(dates[0]).getDay() + 6) % 7; // Monday first
  const cells = dates.map((d, i) => {
    const idx = i + firstDow;
    return { d, x: Math.floor(idx / 7), y: idx % 7, level: levels[d] };
  });
  const weeks = cells.at(-1).x + 1;
  const style = color ? { '--heat-full': color, '--heat-floor': `color-mix(in srgb, ${color} 45%, var(--surface))` } : undefined;
  return (
    <div className="overflow-x-auto" style={style}>
      <svg width={weeks * (size + gap)} height={7 * (size + gap)} role="img" aria-label={label}>
        {cells.map((c) => (
          <rect key={c.d} x={c.x * (size + gap)} y={c.y * (size + gap)} width={size} height={size} rx={3} fill={FILL[c.level] || FILL.none}>
            <title>{`${c.d}: ${WORD[c.level] || ''}`}</title>
          </rect>
        ))}
      </svg>
      <p className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
        {['full', 'floor', 'rest', 'excused'].map((k) => (
          <span key={k} className="flex items-center gap-1">
            <span className="inline-block h-3 w-3 rounded" style={{ background: FILL[k] }} /> {WORD[k].split(',')[0]}
          </span>
        ))}
      </p>
    </div>
  );
}
