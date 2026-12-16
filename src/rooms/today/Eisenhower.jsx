import { FoldHeading } from '../../components/ui/Fold.jsx';
import { useMemo, useState } from 'react';
import { DndContext } from '@dnd-kit/core';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import TaskCard from './TaskCard.jsx';
import Droppable from './Droppable.jsx';
import { useTaskSensors, onTaskDrop } from './useTaskDnd.js';
import { useStore } from '../../store/index.js';
import { useList } from '../../store/hooks.js';
import { useCollections, useToday } from '../../store/useDerived.js';
import { QUADRANTS, upcomingDeadlines } from '../../store/selectors/today.js';
import { Icon } from '../../components/ui/RoomIcon.jsx';

export default function Eisenhower() {
  const today = useToday();
  const tasks = useList('task').filter((t) => !t.done);
  const collections = useCollections();
  const deadlines = useMemo(() => upcomingDeadlines(collections, today), [collections, today]);
  const sensors = useTaskSensors();
  const [dumping, setDumping] = useState(false);
  const [dump, setDump] = useState('');
  const unsorted = tasks.filter((t) => t.brainDump && !t.quadrant);

  function sortDump() {
    const lines = dump.split('\n').map((l) => l.trim()).filter(Boolean);
    const { add } = useStore.getState();
    lines.forEach((title) => add('task', { title, list: 'parking', quadrant: null, brainDump: true, done: false }));
    setDump('');
    setDumping(false);
  }

  return (
    <Card>
      <FoldHeading
        wrapClass=""
        action={
          <Button variant="quiet" onClick={() => setDumping(!dumping)}>
            {dumping ? 'Close brain dump' : 'Brain dump → sort'}
          </Button>
        }
      >
        Eisenhower Matrix
      </FoldHeading>
      <p className="mb-3 text-sm text-muted">Sort by what truly matters, not what shouts loudest. Drag between boxes, or use “Move”.</p>
      {dumping && (
        <div className="mb-4 flex flex-col gap-2">
          <label htmlFor="dump" className="text-sm font-semibold">
            Type everything in your head, one thing per line
          </label>
          <textarea id="dump" rows={5} className={inputClass} value={dump} onChange={(e) => setDump(e.target.value)} />
          <Button onClick={sortDump} disabled={!dump.trim()}>
            Now let's sort them
          </Button>
        </div>
      )}
      <DndContext sensors={sensors} onDragEnd={onTaskDrop}>
        {unsorted.length > 0 && (
          <Droppable id="quad:none" className="mb-3 rounded-xl border border-dashed border-line p-2">
            <p className="mb-1 text-sm font-semibold">To sort ({unsorted.length})</p>
            <div className="flex flex-col gap-1">
              {unsorted.map((t) => (
                <TaskCard key={t.id} task={t} />
              ))}
            </div>
          </Droppable>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {QUADRANTS.map((q) => (
            <Droppable
              key={q.id}
              id={`quad:${q.id}`}
              className={`flex min-h-32 flex-col gap-1 rounded-xl p-3 ${q.gold ? 'border-2 border-[#D4AF37] bg-[#D4AF37]/10' : 'border border-line bg-surface-2'}`}
            >
              <p className="font-semibold">
                {q.gold && <Icon name="Sparkles" size={14} className="mr-1 text-accent" />}
                {q.label}
              </p>
              <p className="mb-1 text-xs text-muted">{q.hint}</p>
              {q.id === 'doFirst' &&
                deadlines.map((d) => (
                  <p key={d.id} className="rounded-lg bg-surface px-2 py-1 text-sm">
                    <Icon name="CalendarDays" size={14} className="mr-1 text-muted" />{d.title} · {d.days === 0 ? 'today' : `in ${d.days} day${d.days === 1 ? '' : 's'}`}
                  </p>
                ))}
              {tasks
                .filter((t) => t.quadrant === q.id)
                .map((t) => (
                  <TaskCard key={t.id} task={t} />
                ))}
            </Droppable>
          ))}
        </div>
      </DndContext>
    </Card>
  );
}
