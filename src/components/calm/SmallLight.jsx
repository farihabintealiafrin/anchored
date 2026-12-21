import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { useStore } from '../../store/index.js';
import { smallLightFor } from '../../store/selectors/calm.js';
import { Icon } from '../ui/RoomIcon.jsx';

const KIND = { goodThing: 'A good thing', savouring: 'A warm moment', kindness: 'A kindness' };

/** "Show me a small light": one random good thing, warm moment or kindness she once kept. */
export default function SmallLight({ className = '' }) {
  const collections = useStore((s) => s.collections);
  const [light, setLight] = useState(null);
  const [empty, setEmpty] = useState(false);
  const show = () => {
    const next = smallLightFor(collections, Math.floor(Math.random() * 1e9), light?.id);
    setEmpty(!next);
    setLight(next);
  };
  const img = light?.images?.[0];
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {light && (
        <figure className="anim-rise rounded-2xl bg-surface-2 p-3 text-left">
          {img?.data && <img src={img.data} alt={img.caption || ''} className="mb-2 max-h-48 w-full rounded-xl object-cover" />}
          <blockquote className="font-heading text-xl leading-snug">{light.text}</blockquote>
          <figcaption className="mt-1 text-xs text-muted">
            {KIND[light.kind] || 'A small light'}
            {light.date ? ` · ${format(parseISO(light.date), 'd MMM yyyy')}` : ''}
          </figcaption>
        </figure>
      )}
      {empty && <p className="text-sm text-muted">No small lights kept yet. A good thing or a warm moment in Heart → Well-being will shine here.</p>}
      <button type="button" onClick={show} className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-surface-2 px-4 text-sm text-ink hover:bg-line">
        <Icon name="Sparkle" size={16} className="text-accent" /> {light ? 'Another small light' : 'Show me a small light'}
      </button>
    </div>
  );
}
