// Drag to reorder, with ↑ ↓ buttons as the accessible alternative everywhere.
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

function Row({ id, index, count, onMove, below, children }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex flex-wrap items-center gap-2 rounded-xl lg:flex-nowrap bg-surface-2 px-2 py-1 ${isDragging ? 'opacity-70 shadow-lg' : ''}`}
    >
      <button className="min-h-11 min-w-8 cursor-grab touch-none text-muted" aria-label="Drag to reorder" {...attributes} {...listeners}>
        ⋮⋮
      </button>
      <div className="min-w-0 flex-1">{children}</div>
      {below && <div className="order-last basis-full pb-1 lg:order-none lg:shrink-0 lg:basis-auto lg:pb-0">{below}</div>}
      <div className="flex shrink-0">
        <button className="min-h-11 min-w-9 rounded-full text-sm text-muted hover:bg-surface disabled:opacity-30" disabled={index === 0} onClick={() => onMove(index, index - 1)} aria-label="Move up">
          ↑
        </button>
        <button className="min-h-11 min-w-9 rounded-full text-sm text-muted hover:bg-surface disabled:opacity-30" disabled={index === count - 1} onClick={() => onMove(index, index + 1)} aria-label="Move down">
          ↓
        </button>
      </div>
    </li>
  );
}

/**
 * items: [{id, ...}], onReorder(newItems), renderItem(item). `renderBelow(item)` is for wider
 * controls: beside the item on a big screen, on their own full-width line on a phone or tablet.
 */
export default function SortableList({ items, onReorder, renderItem, renderBelow, label = 'List' }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const move = (from, to) => onReorder(arrayMove(items, from, to));
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (!over || active.id === over.id) return;
        move(items.findIndex((i) => i.id === active.id), items.findIndex((i) => i.id === over.id));
      }}
    >
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-col gap-2" aria-label={label}>
          {items.map((item, i) => (
            <Row key={item.id} id={item.id} index={i} count={items.length} onMove={move} below={renderBelow?.(item)}>
              {renderItem(item)}
            </Row>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
