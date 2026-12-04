import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { useSettings, useList } from '../../store/hooks.js';
import { useNextPrayer } from '../../hooks/useNextPrayer.js';
import { useToday, useTodayMode } from '../../store/useDerived.js';
import { countdownLabel } from '../../lib/dates.js';
import { duaOfTheDay, VERIFY_NOTE } from '../../data/seed/duas.js';
import { useStore } from '../../store/index.js';

export default function FaithStrip() {
  const settings = useSettings();
  const prayer = useNextPrayer(settings.prayer);
  const today = useToday();
  const mode = useTodayMode();
  const quran = useList('quranLog').filter((q) => q.date === today);
  const dua = duaOfTheDay(new Date());

  return (
    <Card>
      <h2 className="font-heading text-2xl">Faith</h2>
      <div className="mt-3 grid gap-4 md:grid-cols-3">
        <div>
          {mode?.hidePrayers ? (
            <p className="text-sm">You are excused, and still loved. Stay close through dhikr and du'a.</p>
          ) : (
            prayer && (
              <p>
                🕌 <strong>{prayer.name}</strong> {countdownLabel(prayer.msLeft)}
              </p>
            )
          )}
        </div>
        <div>
          {quran.length ? (
            <p>📖 Quran today: logged ✓</p>
          ) : (
            <Button variant="soft" onClick={() => useStore.getState().add('quranLog', { date: today, quick: true })}>
              📖 I read Quran today
            </Button>
          )}
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-muted">Du'a of the day</p>
          <p className="font-arabic text-xl leading-loose" lang="ar" dir="rtl">
            {dua.arabic}
          </p>
          <p className="text-sm italic">{dua.transliteration}</p>
          <p className="text-sm">{dua.meaning}</p>
          <p className="text-xs text-muted">
            {dua.source} · {VERIFY_NOTE}
          </p>
        </div>
      </div>
    </Card>
  );
}
