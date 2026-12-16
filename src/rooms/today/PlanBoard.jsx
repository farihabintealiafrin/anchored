import { FoldHeading } from '../../components/ui/Fold.jsx';
import { useMemo, useState } from 'react';
import { DndContext } from '@dnd-kit/core';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import SortableList from '../../components/ui/SortableList.jsx';
import TaskCard from './TaskCard.jsx';
import Droppable from './Droppable.jsx';
import { useTaskSensors, onTaskDrop } from './useTaskDnd.js';
import { useStore } from '../../store/index.js';
import { useList } from '../../store/hooks.js';
import { useCollections, useDayLog, useToday, useModes } from '../../store/useDerived.js';
import { blocksFor, LISTS } from '../../store/selectors/today.js';

function BlockEditor({ block, onClose, onSave }) {
  const [v, setV] = useState(block);
  return (
    <Modal open onClose={onClose} title={block.id ? 'Edit time block' : 'New time block'}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(v);
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts">{(id) => <input id={id} type="time" className={inputClass} value={v.start} onChange={(e) => setV({ ...v, start: e.target.value })} />}</Field>
          <Field label="Ends">{(id) => <input id={id} type="time" className={inputClass} value={v.end} onChange={(e) => setV({ ...v, end: e.target.value })} />}</Field>
        </div>
        <Field label="What happens here">{(id) => <input id={id} className={inputClass} value={v.label} onChange={(e) => setV({ ...v, label: e.target.value })} />}</Field>
        <Button type="submit">Save</Button>
      </form>
    </Modal>
  );
}

/** Today's schedule (reorderable time blocks) and the three task lists, sharing one drag area. */
export default function PlanBoard() {
  const today = useToday();
  const log = useDayLog(today);
  const modes = useModes();
  const modeKey = log.mode || modes[0]?.key;
  const collections = useCollections();
  const { blocks, isTemplate } = useMemo(() => blocksFor(collections, modeKey, today), [collections, modeKey, today]);
  const tasks = useList('task', 'createdAt').filter((t) => !(t.done && t.doneAt && t.doneAt.slice(0, 10) < today));
  const sensors = useTaskSensors();
  const [editing, setEditing] = useState(null);
  const [newTask, setNewTask] = useState({ today: '', week: '', parking: '' });

  /** Changing today's blocks makes a copy for today, so the template stays as it is. */
  function ownBlocks() {
    if (!isTemplate) return blocks;
    const s = useStore.getState();
    return blocks.map((b, i) => s.add('timeBlock', { modeKey, date: today, start: b.start, end: b.end, label: b.label, order: i, fromTemplate: b.id }));
  }

  function reorder(next) {
    const s = useStore.getState();
    if (isTemplate) {
      next.forEach((b, i) => s.add('timeBlock', { modeKey, date: today, start: b.start, end: b.end, label: b.label, order: i, fromTemplate: b.id }));
      // tasks pinned to template blocks follow their block's copy
      return;
    }
    next.forEach((b, i) => b.order !== i && s.update('timeBlock', b.id, { order: i }));
  }

  function saveBlock(v) {
    const s = useStore.getState();
    if (v.id) {
      const mine = ownBlocks();
      const idx = blocks.findIndex((b) => b.id === v.id);
      s.update('timeBlock', mine[idx].id, { start: v.start, end: v.end, label: v.label });
    } else {
      ownBlocks();
      s.add('timeBlock', { modeKey, date: today, start: v.start, end: v.end, label: v.label, order: blocks.length });
    }
    setEditing(null);
  }

  const blockIds = new Set(blocks.map((b) => b.id));
  const templateToOwn = new Map(blocks.filter((b) => b.fromTemplate).map((b) => [b.fromTemplate, b.id]));
  const blockOf = (t) => (!t.timeBlockId ? null : blockIds.has(t.timeBlockId) ? t.timeBlockId : templateToOwn.get(t.timeBlockId) || null);

  function addTask(list) {
    const title = newTask[list].trim();
    if (!title) return;
    useStore.getState().add('task', { title, list, done: false, date: list === 'today' ? today : null });
    setNewTask({ ...newTask, [list]: '' });
  }

  return (
    <DndContext sensors={sensors} onDragEnd={onTaskDrop}>
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <FoldHeading
            wrapClass=""
            action={
              <Button variant="quiet" onClick={() => setEditing({ start: '09:00', end: '10:00', label: '' })}>
                + Add a block
              </Button>
            }
          >
            Schedule
          </FoldHeading>
          <p className="mb-3 text-sm text-muted">Drag blocks to reorder. Drag a task onto a block to give it a home.</p>
          <SortableList
            label="Time blocks"
            items={blocks}
            onReorder={reorder}
            renderItem={(b) => (
              <Droppable id={`block:${b.id}`} className="rounded-lg p-1">
                <button className="w-full text-left" onClick={() => setEditing(b)} aria-label={`Edit block ${b.label}`}>
                  <span className="text-xs tabular-nums text-muted">
                    {b.start}–{b.end}
                  </span>
                  <span className="block text-sm">{b.label}</span>
                </button>
                <div className="mt-1 flex flex-col gap-1">
                  {tasks
                    .filter((t) => blockOf(t) === b.id)
                    .map((t) => (
                      <TaskCard key={t.id} task={t} blocks={blocks} />
                    ))}
                </div>
              </Droppable>
            )}
          />
        </Card>
        <div className="flex flex-col gap-4 lg:col-span-2">
          {LISTS.map((l) => (
            <Card key={l.id}>
              <FoldHeading name={`Plan list ${l.id}`} className="font-heading text-xl" wrapClass="">{l.label}</FoldHeading>
              <Droppable id={`list:${l.id}`} className="mt-2 flex min-h-16 flex-col gap-1 rounded-xl p-1">
                {tasks
                  .filter((t) => t.list === l.id && !blockOf(t))
                  .map((t) => (
                    <TaskCard key={t.id} task={t} blocks={blocks} />
                  ))}
                {!tasks.some((t) => t.list === l.id && !blockOf(t)) && (
                  <p className="p-2 text-sm text-muted">{l.id === 'parking' ? 'Set thoughts down here so your mind can rest.' : 'Nothing here yet. Want to add one small thing?'}</p>
                )}
              </Droppable>
              <form
                className="mt-2 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  addTask(l.id);
                }}
              >
                <input
                  className={inputClass}
                  placeholder={`Add to ${l.label}`}
                  value={newTask[l.id]}
                  onChange={(e) => setNewTask({ ...newTask, [l.id]: e.target.value })}
                  aria-label={`Add a task to ${l.label}`}
                />
                <Button type="submit" variant="soft" aria-label={`Add to ${l.label}`}>
                  +
                </Button>
              </form>
            </Card>
          ))}
        </div>
      </div>
      {editing && <BlockEditor block={editing} onClose={() => setEditing(null)} onSave={saveBlock} />}
    </DndContext>
  );
}
