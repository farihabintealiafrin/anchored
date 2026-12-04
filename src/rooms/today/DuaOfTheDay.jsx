import { useList } from '../../store/hooks.js';
import { duaOfTheDay, DUAS, VERIFY_NOTE } from '../../data/seed/duas.js';

/** The du'a of the day, from her own bank (falls back to the templates before they load). */
export default function DuaOfTheDay({ date = new Date() }) {
  const bank = useList('dua', 'order');
  const short = (list) => list.filter((d) => !d.long);
  const dua = duaOfTheDay(date, short(bank.length ? bank : DUAS));
  if (!dua) return <p className="text-sm text-muted">Your du'a bank is empty. Add one that comforts you in the Sanctuary.</p>;
  return (
    <div>
      <p className="text-xs uppercase tracking-widest text-muted">Du'a of the day</p>
      <p className="font-arabic text-xl leading-loose" lang="ar" dir="rtl">
        {dua.arabic}
      </p>
      <p className="text-sm italic">{dua.transliteration}</p>
      <p className="text-sm">{dua.meaning}</p>
      <p className="text-xs text-muted">{[dua.source, VERIFY_NOTE].filter(Boolean).join(' · ')}</p>
    </div>
  );
}
