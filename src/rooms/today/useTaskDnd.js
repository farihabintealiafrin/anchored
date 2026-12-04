import { PointerSensor, TouchSensor, KeyboardSensor, useSensor, useSensors } from '@dnd-kit/core';
import { useStore } from '../../store/index.js';

export function useTaskSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor)
  );
}

/** Handles a task dropped on a list, a quadrant or a time block. */
export function onTaskDrop({ active, over }) {
  if (!over || !String(active.id).startsWith('task:')) return;
  const id = String(active.id).slice(5);
  const [kind, target] = String(over.id).split(':');
  const { update } = useStore.getState();
  if (kind === 'list') update('task', id, { list: target, timeBlockId: null });
  if (kind === 'block') update('task', id, { timeBlockId: target, list: 'today' });
  if (kind === 'quad') update('task', id, { quadrant: target === 'none' ? null : target });
}
