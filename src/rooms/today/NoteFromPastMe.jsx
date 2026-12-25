import { useMemo } from 'react';
import Card from '../../components/ui/Card.jsx';
import { useCollections, useToday } from '../../store/useDerived.js';
import { noteFor } from '../../store/selectors/calm.js';
import { useUi } from '../../components/shell/uiStore.js';
import { Icon } from '../../components/ui/RoomIcon.jsx';

/** On a hard (low-energy) day, a note she once wrote for exactly this moment. */
export default function NoteFromPastMe() {
  const collections = useCollections();
  const today = useToday();
  const open = useUi((s) => s.open);
  const seed = Number(today.replaceAll('-', ''));
  const note = useMemo(() => noteFor(collections, 'lowEnergy', seed), [collections.noteFromPastMe, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!note) return null;
  return (
    <Card>
      <p className="text-xs uppercase tracking-widest text-muted">A note from past me</p>
      <p className="mt-2 font-heading text-xl leading-relaxed">{note.text}</p>
      <button type="button" onClick={() => open('calm')} className="mt-3 flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm text-ink">
        <Icon name="Sprout" size={16} /> Open the Calm Sanctuary
      </button>
    </Card>
  );
}
