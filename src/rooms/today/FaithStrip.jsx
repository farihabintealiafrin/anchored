import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { useSettings, useList } from '../../store/hooks.js';
import { useNextPrayer } from '../../hooks/useNextPrayer.js';
import { useToday, useTodayMode } from '../../store/useDerived.js';
import { countdownLabel } from '../../lib/dates.js';
import DuaOfTheDay from './DuaOfTheDay.jsx';
import { useStore } from '../../store/index.js';

export default function FaithStrip() {
  const settings = useSettings();
  const prayer = useNextPrayer(settings.prayer);
  const today = useToday();
  const mode = useTodayMode();
  const quran = useList('quranLog').filter((q) => q.date === today);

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
        <DuaOfTheDay />
      </div>
    </Card>
  );
}
