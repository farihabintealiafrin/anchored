import { useState } from 'react';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { useStore } from '../../store/index.js';
import { useList } from '../../store/hooks.js';
import { useToday } from '../../store/useDerived.js';

export default function OneGoodThing() {
  const today = useToday();
  const kept = useList('wellbeingEntry').filter((w) => w.date === today && w.kind === 'goodThing');
  const [text, setText] = useState('');
  return (
    <Card>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          useStore.getState().add('wellbeingEntry', { date: today, kind: 'goodThing', text: text.trim() });
          setText('');
        }}
      >
        <label htmlFor="good-thing" className="font-heading text-2xl">
          One good thing today?
        </label>
        <div className="flex gap-2">
          <input id="good-thing" className={inputClass} value={text} onChange={(e) => setText(e.target.value)} placeholder="A quiet cup of tea, a kind message…" />
          <Button type="submit" variant="soft">
            Keep
          </Button>
        </div>
      </form>
      {kept.length > 0 && (
        <ul className="mt-2 list-disc pl-5 text-sm">
          {kept.map((k) => (
            <li key={k.id}>{k.text}</li>
          ))}
        </ul>
      )}
    </Card>
  );
}
