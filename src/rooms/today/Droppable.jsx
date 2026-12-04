import { useDroppable } from '@dnd-kit/core';

export default function Droppable({ id, className = '', children, highlight = 'ring-2 ring-ring', ...rest }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={`${className} ${isOver ? highlight : ''}`} {...rest}>
      {children}
    </div>
  );
}
