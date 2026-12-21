import { useState } from 'react';
import Card from '../../components/ui/Card.jsx';
import { FoldHeading } from '../../components/ui/Fold.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { useStore } from '../../store/index.js';
import { toast } from '../../components/ui/toastStore.js';
import { useToday } from '../../store/useDerived.js';
import { REACTIONS } from '../../store/selectors/heart.js';

/**
 * The 1-tap check-in: one word for how it feels, a sentence or two if she likes, Save. It is a
 * reflection (kind 'checkin') so it sits in All my writing with its reaction badge. No pressure
 * to write a "proper" entry.
 */
export default function ReactionCheckIn() {
  const today = useToday();
  const [reaction, setReaction] = useState('');
  const [text, setText] = useState('');
  const save = (e) => {
    e.preventDefault();
    if (!reaction) return;
    useStore.getState().add('reflection', { date: today, kind: 'checkin', reaction, prompt: '', title: '', body: text.trim(), tags: [], maybePublish: false });
    toast({ message: 'Kept. That counts as writing today.' });
    setReaction('');
    setText('');
  };
  return (
    <Card>
      <FoldHeading wrapClass="" name="reaction-checkin">
        How Does It Feel, Right Now?
      </FoldHeading>
      <p className="mb-3 text-sm text-muted">One tap. A sentence or two if you like. That's a whole entry.</p>
      <form onSubmit={save} className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Reaction">
          {REACTIONS.map((r) => (
            <button key={r} type="button" role="radio" aria-checked={reaction === r} onClick={() => setReaction(reaction === r ? '' : r)} className={`min-h-11 rounded-full px-3 text-sm ${reaction === r ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink hover:bg-line'}`}>
              {r}
            </button>
          ))}
        </div>
        {reaction && (
          <>
            <label htmlFor="reaction-text" className="sr-only">
              A sentence or two (optional)
            </label>
            <textarea id="reaction-text" rows={2} className={inputClass} placeholder="A sentence or two, if you like" value={text} onChange={(e) => setText(e.target.value)} />
            <Button type="submit" className="self-start">
              Save
            </Button>
          </>
        )}
      </form>
    </Card>
  );
}
