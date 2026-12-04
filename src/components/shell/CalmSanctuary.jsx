import { useUi } from './uiStore.js';
import Button from '../ui/Button.jsx';
import { CALM_QUOTES } from '../../data/seed/quotes.js';

/**
 * The 🌿 Calm overlay. Phase 1 gives the quiet frame: the first quote, a breathing circle and the du'a.
 * Phase 3 adds soundscapes, the slow voice, box/4-7-8 breathing, the somatic check-in and notes from past me.
 */
export default function CalmSanctuary() {
  const { calm, close } = useUi();
  if (!calm) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Calm Sanctuary" className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1f2a24]/95 p-6 text-[#f1efe6]">
      <div className="anim-rise flex max-w-xl flex-col items-center gap-8 text-center">
        <div aria-hidden="true" className="h-40 w-40 rounded-full bg-[#8faa8c]/40" style={{ animation: 'breathe 8s ease-in-out infinite' }} />
        <p className="text-sm opacity-80">Breathe in as the circle grows, out as it softens.</p>
        <blockquote className="font-heading text-2xl leading-snug md:text-3xl">“{CALM_QUOTES[0].text}”</blockquote>
        <p className="font-arabic text-2xl" lang="ar" dir="rtl">
          حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ
        </p>
        <p className="text-sm opacity-80">Hasbunallahu wa ni'mal wakeel — Allah is sufficient for us, and He is the best disposer of affairs.</p>
        <Button className="px-10 py-4 text-lg" onClick={() => close('calm')} autoFocus>
          I'm okay now
        </Button>
      </div>
    </div>
  );
}
