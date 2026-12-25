import { useState } from 'react';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useList } from '../../store/hooks.js';
import { useStore } from '../../store/index.js';
import { SURAHS, juzOf, surahName, quranComUrl, QURAN_COM } from '../../data/quran.js';
import { OutLink } from './shared.jsx';
import { dayKey } from '../../lib/dates.js';

/** The large Quran.com card. It opens in a new tab (never an iframe) so her sign-in stays intact. */
export function QuranPortal() {
  return (
    <OutLink
      href={QURAN_COM}
      className="group relative flex min-h-40 flex-col justify-between overflow-hidden rounded-soft bg-accent p-6 text-accent-ink shadow-sm transition duration-300 hover:opacity-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
    >
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-8 right-2 opacity-15">
        <Icon name="BookOpen" size={150} strokeWidth={1} />
      </span>
      <span className="flex items-center gap-2 text-sm uppercase tracking-widest opacity-90">
        <Icon name="BookOpen" size={18} /> Quran.com
      </span>
      <span className="mt-6 block">
        <span className="block font-heading text-3xl">Open the Qur'an</span>
        <span className="mt-1 flex items-center gap-1 text-sm opacity-90">
          Opens in a new tab, so you stay signed in <Icon name="ExternalLink" size={14} />
        </span>
      </span>
    </OutLink>
  );
}

/** "Continue where I left off": surah, ayah and juz. */
export function QuranBookmark() {
  const mark = useList('quranBookmark')[0];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ surah: '', ayah: '' });
  const max = SURAHS[Number(draft.surah) - 1]?.ayahs || 286;

  function open() {
    setDraft({ surah: mark?.surah || 1, ayah: mark?.ayah || 1 });
    setEditing(true);
  }
  function save(e) {
    e.preventDefault();
    const surah = Number(draft.surah) || 1;
    const ayah = Math.min(Math.max(1, Number(draft.ayah) || 1), SURAHS[surah - 1].ayahs);
    useStore.getState().setSingleton('quranBookmark', { surah, ayah, juz: juzOf(surah, ayah), savedOn: dayKey() });
    setEditing(false);
  }

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 font-heading text-2xl">
        <Icon name="Bookmark" size={20} className="text-accent" /> Continue where I left off
      </h2>
      {editing ? (
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-[1fr_8rem]">
          <Field label="Surah">
            {(id) => (
              <select id={id} className={inputClass} value={draft.surah} onChange={(e) => setDraft({ surah: e.target.value, ayah: 1 })}>
                {SURAHS.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number}. {s.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Ayah" hint={`1 to ${max} · Juz ${juzOf(draft.surah, draft.ayah)}`}>
            {(id) => <input id={id} type="number" inputMode="numeric" min={1} max={max} className={inputClass} value={draft.ayah} onChange={(e) => setDraft((d) => ({ ...d, ayah: e.target.value }))} />}
          </Field>
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit">Save my place</Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : mark?.surah ? (
        <>
          <p className="text-lg">
            <span className="font-semibold">{surahName(mark.surah)}</span> {mark.surah}:{mark.ayah} <span className="text-muted">· Juz {mark.juz}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <OutLink href={quranComUrl(mark.surah, mark.ayah)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-accent-ink hover:opacity-90">
              Continue on Quran.com <Icon name="ExternalLink" size={16} />
            </OutLink>
            <Button variant="soft" onClick={open}>
              <Icon name="Pencil" size={16} /> Move my bookmark
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">No bookmark yet. Save your place and it will be here next time.</p>
          <Button variant="soft" className="w-fit" onClick={open}>
            <Icon name="Bookmark" size={16} /> Save my place
          </Button>
        </>
      )}
    </Card>
  );
}
