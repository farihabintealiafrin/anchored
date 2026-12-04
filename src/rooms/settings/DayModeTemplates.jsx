import { useMemo, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import SortableList from '../../components/ui/SortableList.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { useStore } from '../../store/index.js';
import { useCollections, useModes } from '../../store/useDerived.js';
import { blocksFor } from '../../store/selectors/today.js';

/** Settings → Day-mode templates: edit each mode's time blocks. */
export default function DayModeTemplates() {
  const modes = useModes();
  const [key, setKey] = useState(modes[0]?.key);
  const collections = useCollections();
  const mode = modes.find((m) => m.key === key) || modes[0];
  const { blocks } = useMemo(() => blocksFor(collections, mode?.key, null), [collections, mode]);
  const s = useStore.getState();
  if (!mode) return <p className="text-muted">Day modes appear here after the first open of Today.</p>;
  const templates = blocks.filter((b) => !b.date);
  return (
    <div className="flex flex-col gap-3">
      <select className={inputClass} value={mode.key} onChange={(e) => setKey(e.target.value)} aria-label="Day mode">
        {modes.map((m) => (
          <option key={m.id} value={m.key}>
            {m.icon} {m.name}
          </option>
        ))}
      </select>
      <div className="flex flex-wrap gap-4 text-sm">
        {[
          ['floorsOn', 'Habits switch to floors'],
          ['hidePrayers', 'Prayer check-ins rest (Period Mode)'],
          ['softTheme', 'Soften the theme'],
          ['logsFast', 'Logs a fast'],
        ].map(([k, label]) => (
          <label key={k} className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={!!mode[k]} onChange={(e) => s.update('dayModeTemplate', mode.id, { [k]: e.target.checked })} />
            {label}
          </label>
        ))}
      </div>
      <SortableList
        label="Template blocks"
        items={templates}
        onReorder={(list) => list.forEach((b, i) => b.order !== i && s.update('timeBlock', b.id, { order: i }))}
        renderItem={(b) => (
          <div className="flex flex-wrap items-center gap-1">
            <input type="time" className="min-h-11 rounded-lg bg-surface px-2" defaultValue={b.start} onBlur={(e) => s.update('timeBlock', b.id, { start: e.target.value })} aria-label="Start" />
            <input type="time" className="min-h-11 rounded-lg bg-surface px-2" defaultValue={b.end} onBlur={(e) => s.update('timeBlock', b.id, { end: e.target.value })} aria-label="End" />
            <input className="min-h-11 min-w-0 flex-1 rounded-lg bg-surface px-2" defaultValue={b.label} onBlur={(e) => s.update('timeBlock', b.id, { label: e.target.value })} aria-label="Label" />
            <button className="min-h-11 px-2 text-muted" onClick={() => s.remove('timeBlock', b.id, { label: 'Block removed' })} aria-label="Remove block">
              ✕
            </button>
          </div>
        )}
      />
      <Button variant="soft" onClick={() => s.add('timeBlock', { modeKey: mode.key, date: null, start: '09:00', end: '10:00', label: 'New block', order: templates.length })}>
        + Add a block
      </Button>
    </div>
  );
}
