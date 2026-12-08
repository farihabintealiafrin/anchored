import { useState } from 'react';
import Modal from './Modal.jsx';
import { Icon } from './RoomIcon.jsx';
import { toast } from './toastStore.js';
import { shrinkImage, PHOTO } from '../../lib/images.js';

export const MAX_PICTURES = 6;
const newId = () => `img-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Thumbnails that open a larger view. Read-only. */
export function ImageStrip({ images = [], label = 'Pictures' }) {
  const [open, setOpen] = useState(null);
  if (!images.length) return null;
  const shown = images.find((x) => x.id === open);
  return (
    <>
      <ul className="flex flex-wrap gap-2" aria-label={label}>
        {images.map((img, i) => (
          <li key={img.id}>
            <button type="button" onClick={() => setOpen(img.id)} className="block h-24 w-24 overflow-hidden rounded-xl bg-surface-2 focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Open picture ${i + 1}${img.caption ? `: ${img.caption}` : ''}`}>
              <img src={img.data} alt={img.caption || ''} className="h-full w-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
      {shown && (
        <Modal open onClose={() => setOpen(null)} title={shown.caption || 'Picture'} wide>
          <img src={shown.data} alt={shown.caption || ''} className="mx-auto max-h-[70vh] w-auto rounded-2xl" />
        </Modal>
      )}
    </>
  );
}

/** Add, caption and remove pictures for an entry. Photos are shrunk on this device first. */
export default function ImageAttach({ images = [], onChange, id = 'pictures' }) {
  const [busy, setBusy] = useState(false);
  const add = async (files) => {
    const room = MAX_PICTURES - images.length;
    const list = [...(files || [])].slice(0, Math.max(0, room));
    if (!list.length) {
      if (files?.length) toast({ message: `Up to ${MAX_PICTURES} pictures per entry, to keep things light.` });
      return;
    }
    setBusy(true);
    const added = [];
    for (const f of list) {
      try {
        const { data, width, height } = await shrinkImage(f, PHOTO);
        added.push({ id: newId(), data, width, height, caption: '', addedAt: new Date().toISOString() });
      } catch (e) {
        toast({ message: e.message || "One picture couldn't be added. The others are fine." });
      }
    }
    setBusy(false);
    if (added.length) onChange([...images, ...added]);
  };
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-wrap gap-3" aria-label="Pictures in this entry">
        {images.map((img, i) => (
          <li key={img.id} className="flex w-28 flex-col gap-1">
            <img src={img.data} alt={img.caption || `Picture ${i + 1}`} className="h-28 w-28 rounded-xl object-cover" />
            <label htmlFor={`${id}-cap-${img.id}`} className="sr-only">
              Caption for picture {i + 1}
            </label>
            <input
              id={`${id}-cap-${img.id}`}
              className="min-h-11 w-full rounded-lg border border-line bg-surface px-2 text-xs text-ink"
              placeholder="Caption"
              value={img.caption || ''}
              onChange={(e) => onChange(images.map((x) => (x.id === img.id ? { ...x, caption: e.target.value } : x)))}
            />
            <button type="button" className="min-h-11 text-xs underline underline-offset-4" onClick={() => onChange(images.filter((x) => x.id !== img.id))}>
              Remove picture {i + 1}
            </button>
          </li>
        ))}
      </ul>
      {images.length < MAX_PICTURES && (
        <label htmlFor={`${id}-file`} className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-semibold hover:bg-line focus-within:ring-2 focus-within:ring-ring">
          <Icon name="Paperclip" size={16} /> {busy ? 'Adding…' : images.length ? 'Add more pictures' : 'Attach pictures'}
          <input id={`${id}-file`} type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={(e) => (add(e.target.files), (e.target.value = ''))} />
        </label>
      )}
      <p className="text-xs text-muted">From your phone's gallery or camera, or your laptop. Up to {MAX_PICTURES}, shrunk on this device before saving.</p>
    </div>
  );
}
