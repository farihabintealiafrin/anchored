import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { useStore } from '../../store/index.js';
import { LISTS, QUADRANTS } from '../../store/selectors/today.js';
import { Icon } from '../../components/ui/RoomIcon.jsx';

/** One task: drag it anywhere, or use the "Move to" menu (the accessible way). */
export default function TaskCard({ task, blocks = [], showMove = true }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: `task:${task.id}` });
  const { update, remove } = useStore.getState();

  function move(value) {
    const [kind, id] = value.split(':');
    if (kind === 'list') update('task', task.id, { list: id, timeBlockId: null });
    if (kind === 'quad') update('task', task.id, { quadrant: id === 'none' ? null : id });
    if (kind === 'block') update('task', task.id, { timeBlockId: id, list: 'today' });
  }

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={`flex items-center gap-2 rounded-xl border border-line bg-surface px-2 py-1 text-ink ${isDragging ? 'z-50 opacity-80 shadow-lg' : ''}`}
    >
      <button className="min-h-11 min-w-6 cursor-grab touch-none text-muted" aria-label={`Drag ${task.title}`} {...attributes} {...listeners}>
        ⋮⋮
      </button>
      <input
        type="checkbox"
        className="h-5 w-5 shrink-0 accent-[var(--accent)]"
        checked={!!task.done}
        onChange={(e) => {
          update('task', task.id, { done: e.target.checked, doneAt: e.target.checked ? new Date().toISOString() : null });
          // A plan step sent to Today is ticked in Opportunities too.
          if (task.opportunityStepId) update('opportunityStep', task.opportunityStepId, { done: e.target.checked, doneOn: e.target.checked ? task.date || null : null });
        }}
        aria-label={`Done: ${task.title}`}
      />
      <span className={`min-w-0 flex-1 break-words text-sm ${task.done ? 'text-muted line-through' : ''}`}>
        {task.quadrant === 'schedule' && (
          <span title="Growth Zone" aria-label="Growth Zone">
            <Icon name="Sparkles" size={13} className="mr-1 text-accent" />
          </span>
        )}
        {task.title}
      </span>
      {showMove && (
        <select
          aria-label={`Move ${task.title}`}
          className="min-h-11 w-24 rounded-lg bg-surface-2 text-xs"
          value=""
          onChange={(e) => {
            if (e.target.value === 'remove') remove('task', task.id, { label: 'Task removed' });
            else if (e.target.value) move(e.target.value);
          }}
        >
          <option value="">Move…</option>
          <optgroup label="List">
            {LISTS.map((l) => (
              <option key={l.id} value={`list:${l.id}`}>
                {l.label}
              </option>
            ))}
          </optgroup>
          <optgroup label="Matrix">
            {QUADRANTS.map((q) => (
              <option key={q.id} value={`quad:${q.id}`}>
                {q.label}
              </option>
            ))}
            <option value="quad:none">Out of the matrix</option>
          </optgroup>
          {blocks.length > 0 && (
            <optgroup label="Time block">
              {blocks.map((b) => (
                <option key={b.id} value={`block:${b.id}`}>
                  {b.start} {b.label}
                </option>
              ))}
            </optgroup>
          )}
          <option value="remove">Remove</option>
        </select>
      )}
    </div>
  );
}
