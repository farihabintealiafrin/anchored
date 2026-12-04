import { useEffect, useMemo, useRef, useState } from 'react';
import { useUi } from './uiStore.js';
import { useStore } from '../../store/index.js';
import { useSettings } from '../../store/hooks.js';
import { noteFor } from '../../store/selectors/calm.js';
import { VERIFY_NOTE } from '../../data/seed/quotes.js';
import { stopSpeaking } from '../../lib/speech.js';
import Breathing from '../calm/Breathing.jsx';
import SoundMixer from '../calm/SoundMixer.jsx';
import SlowVoice from '../calm/SlowVoice.jsx';
import SomaticCheckIn from '../calm/SomaticCheckIn.jsx';
import CalmLibrary from '../calm/CalmLibrary.jsx';
import { useShuffle, ShuffleControls } from '../calm/Shuffle.jsx';

function Panel({ title, children, className = '' }) {
  return (
    <section className={`rounded-soft border border-line bg-surface p-5 text-ink shadow-sm ${className}`}>
      {title && <h2 className="mb-3 font-heading text-2xl">{title}</h2>}
      {children}
    </section>
  );
}

/** The 🌿 Calm Sanctuary: a full-screen quiet place, opened from the top bar, the palette, or a hard day. */
export default function CalmSanctuary() {
  const { calm, close } = useUi();
  if (!calm) return null;
  return <Sanctuary onClose={() => close('calm')} />;
}

function Sanctuary({ onClose }) {
  const settings = useSettings();
  const calmSettings = settings.calm;
  const saveCalm = (patch) => useStore.getState().setSingleton('settings', { calm: { ...calmSettings, ...patch } });
  const [seed] = useState(() => Math.floor(Math.random() * 1e9));
  const [editing, setEditing] = useState(false);
  const mixer = useRef(null);
  const collections = useStore((s) => s.collections);
  const note = useMemo(() => noteFor(collections, 'calm', seed), [collections.noteFromPastMe, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const closeRef = useRef(null);

  const quotes = useShuffle('quote', { seed, firstSeedKey: 'bumblebee', favouritesOnly: calmSettings.favQuotesOnly, auto: calmSettings.autoQuotes, everyMs: 25000 });
  const duas = useShuffle('dua', { seed: seed + 7, favouritesOnly: calmSettings.favDuasOnly, auto: calmSettings.autoDuas, everyMs: 40000 });
  const quote = quotes.item;
  const dua = duas.item;

  function leave() {
    stopSpeaking();
    mixer.current?.close();
    mixer.current = null;
    onClose();
  }

  useEffect(() => {
    const prev = document.activeElement;
    const onKey = (e) => e.key === 'Escape' && leave();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      stopSpeaking();
      mixer.current?.close();
      prev?.focus?.();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div role="dialog" aria-modal="true" aria-label="Calm Sanctuary" className="app-bg fixed inset-0 z-[70] overflow-y-auto text-[color:var(--shell-text)]">
      <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 pb-32 pt-6 md:pt-10">
        <header className="text-center">
          <p className="text-sm text-[color:var(--shell-muted)]">🌿 Calm Sanctuary</p>
          <h1 className="font-heading text-3xl">You're safe here. Take your time.</h1>
        </header>


        <Panel>
          {quote ? (
            <figure key={quote.id} className="anim-rise text-center" aria-live="polite">
              <blockquote className="font-heading text-2xl leading-snug md:text-3xl">“{quote.text}”</blockquote>
              {quote.author && <figcaption className="mt-2 text-sm text-muted">{quote.author}</figcaption>}
              {quote.verify && <p className="mt-1 text-xs text-muted">{VERIFY_NOTE}</p>}
            </figure>
          ) : (
            <p className="text-center text-muted">No quotes here yet. Want to write one small thing?</p>
          )}
          <ShuffleControls
            what="quote"
            collection="quote"
            shuffle={quotes}
            item={quote}
            auto={calmSettings.autoQuotes}
            onAuto={(v) => saveCalm({ autoQuotes: v })}
            favOnly={calmSettings.favQuotesOnly}
            onFavOnly={(v) => saveCalm({ favQuotesOnly: v })}
          />
        </Panel>

        <Panel>
          <Breathing pattern={calmSettings.breath} onPattern={(breath) => saveCalm({ breath })} />
        </Panel>

        <Panel>
          {dua ? (
            <div key={dua.id} className="anim-rise text-center" aria-live="polite">
              <p className="text-xs uppercase tracking-widest text-muted">{dua.kind === 'dhikr' ? 'Dhikr' : "Du'a"}</p>
              <p className="font-arabic text-3xl leading-loose" lang="ar" dir="rtl">
                {dua.arabic}
              </p>
              <p className="italic">{dua.transliteration}</p>
              <p className="mt-1">{dua.meaning}</p>
              <p className="mt-1 text-xs text-muted">
                {[dua.source, VERIFY_NOTE].filter(Boolean).join(' · ')}
              </p>
            </div>
          ) : (
            <p className="text-center text-muted">No du'as here yet. Add one that comforts you.</p>
          )}
          <ShuffleControls
            what="du'a"
            collection="dua"
            shuffle={duas}
            item={dua}
            auto={calmSettings.autoDuas}
            onAuto={(v) => saveCalm({ autoDuas: v })}
            favOnly={calmSettings.favDuasOnly}
            onFavOnly={(v) => saveCalm({ favDuasOnly: v })}
          />
        </Panel>

        {note && (
          <Panel>
            <p className="text-xs uppercase tracking-widest text-muted">A note from past me</p>
            <p className="mt-2 font-heading text-xl leading-relaxed">{note.text}</p>
          </Panel>
        )}

        <Panel title="Sounds">
          <SoundMixer mixerRef={mixer} />
        </Panel>

        <Panel title="A slow voice">
          <SlowVoice readText={quote?.text} />
        </Panel>

        <Panel title="Body check-in">
          <SomaticCheckIn />
        </Panel>

        <Panel>
          {editing ? (
            <>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-heading text-2xl">Your words</h2>
                <button type="button" className="min-h-11 rounded-full bg-surface-2 px-4 text-sm" onClick={() => setEditing(false)}>
                  Done
                </button>
              </div>
              <CalmLibrary />
            </>
          ) : (
            <button type="button" className="min-h-11 w-full rounded-full bg-surface-2 px-4 text-ink" onClick={() => setEditing(true)}>
              ✎ Add or edit your quotes, du'as and notes
            </button>
          )}
        </Panel>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-[color:var(--bg)] to-transparent px-4 pb-5 pt-10">
        <button
          ref={closeRef}
          type="button"
          onClick={leave}
          autoFocus
          className="pointer-events-auto min-h-14 w-full max-w-sm rounded-full bg-accent px-10 py-4 text-lg font-semibold text-accent-ink shadow-lg"
        >
          I'm okay now
        </button>
      </div>
    </div>
  );
}
