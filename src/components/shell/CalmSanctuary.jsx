import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUi } from './uiStore.js';
import { useStore } from '../../store/index.js';
import { useSettings } from '../../store/hooks.js';
import { isLive } from '../../store/records.js';
import { VERIFY_NOTE } from '../../data/seed/quotes.js';
import { stopSpeaking } from '../../lib/speech.js';
import Breathing from '../calm/Breathing.jsx';
import SoundMixer from '../calm/SoundMixer.jsx';
import SlowVoice from '../calm/SlowVoice.jsx';
import SomaticCheckIn from '../calm/SomaticCheckIn.jsx';
import { useShuffle, ShuffleControls } from '../calm/Shuffle.jsx';
import { useSoundscape, countdownText } from '../calm/useSoundscape.js';
import { Icon } from '../ui/RoomIcon.jsx';
import PauseRedirect from '../calm/PauseRedirect.jsx';
import SmallLight from '../calm/SmallLight.jsx';
import { ProgressReceipt } from '../../rooms/home/ProofOfProgress.jsx';

export const SECTIONS = [
  { key: 'quote', label: 'Quote', icon: 'MessageSquareQuote' },
  { key: 'dua', label: "Du'a & Dhikr", icon: 'HandHeart' },
  { key: 'notes', label: 'Notes', icon: 'MailOpen' },
  { key: 'pause', label: 'Pause & redirect', icon: 'Hand' },
  { key: 'sound', label: 'Sound', icon: 'Music' },
  { key: 'breathe', label: 'Breathe', icon: 'Wind' },
  { key: 'voice', label: 'Voice', icon: 'Volume2' },
  { key: 'body', label: 'Body check-in', icon: 'HeartPulse' },
  { key: 'proof', label: 'Proof of progress', icon: 'Receipt' },
];

/** Each opening starts on Quote or Du'a & Dhikr, at random. Nothing is remembered between openings. */
export function openingSection(random = Math.random) {
  return random() < 0.5 ? 'quote' : 'dua';
}

/** Arrow keys and swipes belong to the control she's using (sliders, menus, text boxes), not to the sections. */
function ownsArrows(el) {
  return !!el?.closest?.('input, select, textarea, [role="listbox"], [contenteditable="true"]');
}

/** The Calm Sanctuary: a soft, blurred layer over whatever she was doing, one calm card at a time. */
export default function CalmSanctuary() {
  const { calm, close } = useUi();
  if (!calm) return null;
  return <Sanctuary onClose={() => close('calm')} />;
}

const sizeFor = (text = '', big, mid, small) => (text.length > 150 ? small : text.length > 90 ? mid : big);
const arabicSize = (text = '') =>
  text.length > 110 ? 'text-lg leading-relaxed md:text-2xl md:leading-loose' : text.length > 60 ? 'text-xl leading-relaxed md:text-3xl md:leading-loose' : 'text-2xl leading-loose md:text-3xl';

function Sanctuary({ onClose }) {
  const navigate = useNavigate();
  const calmSettings = useSettings().calm;
  const saveCalm = (patch) => useStore.getState().setSingleton('settings', { calm: { ...calmSettings, ...patch } });
  const [seed] = useState(() => Math.floor(Math.random() * 1e9));
  // open('calm', 'pause') opens straight on a section; a plain open('calm') starts on Quote or Du'a.
  const [section, setSection] = useState(() => {
    const asked = useUi.getState().calm;
    return typeof asked === 'string' && SECTIONS.some((x) => x.key === asked) ? asked : openingSection();
  });
  const [noteIndex, setNoteIndex] = useState(() => seed);
  const sound = useSoundscape();
  const touch = useRef(null);
  const tabRefs = useRef({});

  const quotes = useShuffle('quote', { seed, firstSeedKey: 'bumblebee', favouritesOnly: calmSettings.favQuotesOnly, auto: calmSettings.autoQuotes, everyMs: 25000 });
  const duas = useShuffle('dua', { seed: seed + 7, favouritesOnly: calmSettings.favDuasOnly, auto: calmSettings.autoDuas, everyMs: 40000 });
  const notesById = useStore((s) => s.collections.noteFromPastMe);
  const notes = useMemo(() => Object.values(notesById || {}).filter((n) => isLive(n) && (!n.showOn?.length || n.showOn.includes('calm'))), [notesById]);
  const note = notes.length ? notes[noteIndex % notes.length] : null;
  const quote = quotes.item;
  const dua = duas.item;

  const index = SECTIONS.findIndex((s) => s.key === section);
  const go = (step) => setSection(SECTIONS[(index + step + SECTIONS.length) % SECTIONS.length].key);

  function leave() {
    stopSpeaking();
    sound.close();
    onClose();
  }

  function editMine(kind) {
    leave();
    navigate(`/settings?edit=${kind}`);
  }

  // Esc closes; ← → move between sections (unless a slider or menu has the keys).
  const keys = useRef(null);
  keys.current = (e) => {
    if (e.key === 'Escape') return leave();
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !ownsArrows(e.target) && !e.altKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      go(e.key === 'ArrowRight' ? 1 : -1);
    }
  };
  useEffect(() => {
    const prev = document.activeElement;
    const onKey = (e) => keys.current(e);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      stopSpeaking();
      prev?.focus?.();
    };
  }, []);

  // Keep the active circle in view on a small screen.
  useEffect(() => {
    tabRefs.current[section]?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }, [section]);

  // Swipe left/right on the card to change section. Not when the swipe starts on a slider or text box.
  const onTouchStart = (e) => {
    const t = e.touches[0];
    touch.current = ownsArrows(e.target) ? null : { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };

  const keepOpen = (e) => {
    if (!e.target.closest('[data-keep-open]')) leave();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Calm Sanctuary"
      onClick={keepOpen}
      className="sanctuary-layer fixed inset-0 z-[70] flex flex-col items-center justify-between gap-2 overflow-hidden px-3 pb-3 pt-2 md:px-6 md:pb-6 md:pt-6"
    >
      {/* Section switcher */}
      <nav data-keep-open aria-label="Sanctuary sections" className="w-full max-w-2xl">
        <div className="flex gap-0.5 overflow-x-auto rounded-soft border border-line bg-surface p-1.5 shadow-sm md:justify-center" role="tablist">
          {SECTIONS.map((s) => {
            const on = s.key === section;
            return (
              <button
                key={s.key}
                ref={(el) => (tabRefs.current[s.key] = el)}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls="sanctuary-card"
                onClick={() => setSection(s.key)}
                className="flex w-[4.6rem] shrink-0 flex-col items-center gap-1 rounded-2xl px-1 py-1 text-ink"
              >
                <span
                  aria-hidden="true"
                  className={`flex h-11 w-11 items-center justify-center rounded-full transition duration-300 ${on ? 'bg-accent text-accent-ink ring-2 ring-[var(--ring)] ring-offset-2 ring-offset-[var(--surface)]' : 'bg-surface-2'}`}
                >
                  <Icon name={s.icon} size={20} />
                </span>
                <span className={`text-center text-[11px] leading-tight ${on ? 'font-semibold text-ink' : 'text-muted'}`}>{s.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* The one calm card */}
      <div className="flex min-h-0 w-full max-w-2xl flex-1 items-center gap-2">
        <button type="button" data-keep-open onClick={() => go(-1)} aria-label="Previous section" className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-sm md:flex">
          ‹
        </button>
        <section
          id="sanctuary-card"
          data-keep-open
          role="tabpanel"
          aria-label={SECTIONS[index].label}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          className="flex max-h-full min-h-0 w-full flex-1 flex-col overflow-y-auto rounded-soft border border-line bg-surface px-4 py-3 text-ink shadow-xl md:p-7"
        >
          <div key={section} className="anim-rise m-auto flex w-full flex-col items-center">
            {section === 'quote' &&
              (quote ? (
                <>
                  <figure className="text-center" aria-live="polite">
                    <blockquote className={`font-heading leading-snug ${sizeFor(quote.text, 'text-2xl md:text-3xl', 'text-xl md:text-3xl', 'text-lg md:text-2xl')}`}>“{quote.text}”</blockquote>
                    {quote.author && <figcaption className="mt-2 text-sm text-muted">{quote.author}</figcaption>}
                    {quote.verify && <p className="mt-1 text-xs text-muted">{VERIFY_NOTE}</p>}
                  </figure>
                  <ShuffleControls
                    what="quote"
                    collection="quote"
                    shuffle={quotes}
                    item={quote}
                    auto={calmSettings.autoQuotes}
                    onAuto={(v) => saveCalm({ autoQuotes: v })}
                    favOnly={calmSettings.favQuotesOnly}
                    onFavOnly={(v) => saveCalm({ favQuotesOnly: v })}
                    onEdit={() => editMine('quote')}
                  />
                </>
              ) : (
                <Empty onClick={() => editMine('quote')}>No quotes here yet. Want to write one small thing?</Empty>
              ))}

            {section === 'dua' &&
              (dua ? (
                <>
                  <div className="text-center" aria-live="polite">
                    <p className="text-xs uppercase tracking-widest text-muted">{dua.kind === 'dhikr' ? 'Dhikr' : "Du'a"}</p>
                    <p className={`font-arabic ${arabicSize(dua.arabic)}`} lang="ar" dir="rtl">
                      {dua.arabic}
                    </p>
                    <p className="text-xs italic md:text-base">{dua.transliteration}</p>
                    <p className="mt-1 text-sm md:text-base">{dua.meaning}</p>
                    <p className="mt-1 text-xs text-muted">{[dua.source, VERIFY_NOTE].filter(Boolean).join(' · ')}</p>
                  </div>
                  <ShuffleControls
                    what="du'a"
                    collection="dua"
                    shuffle={duas}
                    item={dua}
                    auto={calmSettings.autoDuas}
                    onAuto={(v) => saveCalm({ autoDuas: v })}
                    favOnly={calmSettings.favDuasOnly}
                    onFavOnly={(v) => saveCalm({ favDuasOnly: v })}
                    onEdit={() => editMine('dua')}
                  />
                </>
              ) : (
                <Empty onClick={() => editMine('dua')}>No du'as here yet. Add one that comforts you.</Empty>
              ))}

            {section === 'notes' &&
              (note ? (
                <div className="text-center">
                  <p className="text-xs uppercase tracking-widest text-muted">A note from past me</p>
                  <p className={`mt-3 font-heading leading-relaxed ${sizeFor(note.text, 'text-2xl', 'text-xl', 'text-lg')}`}>{note.text}</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {notes.length > 1 && (
                      <button type="button" onClick={() => setNoteIndex((i) => i + 1)} className="min-h-11 rounded-full bg-surface-2 px-4 text-ink">
                        Another note
                      </button>
                    )}
                  </div>
                  <EditLink onClick={() => editMine('noteFromPastMe')}>Write a note for a hard day</EditLink>
                </div>
              ) : (
                <Empty onClick={() => editMine('noteFromPastMe')}>No notes yet. Want to leave one for a hard day?</Empty>
              ))}
            {section === 'notes' && <SmallLight className="mt-6 w-full items-center" />}

            {section === 'sound' && (
              <>
                <h2 className="mb-3 self-start font-heading text-2xl">Sounds</h2>
                <SoundMixer sound={sound} />
              </>
            )}

            {section === 'breathe' && <Breathing pattern={calmSettings.breath} onPattern={(breath) => saveCalm({ breath })} />}

            {section === 'voice' && (
              <>
                <h2 className="mb-3 self-start font-heading text-2xl">A Slow Voice</h2>
                <div className="w-full">
                  <SlowVoice readText={quote?.text} />
                </div>
              </>
            )}

            {section === 'pause' && <PauseRedirect />}

            {section === 'body' && <SomaticCheckIn />}
            {section === 'proof' && (
              <div className="flex w-full flex-col gap-2">
                <h2 className="self-start font-heading text-2xl">Proof of Progress</h2>
                <p className="text-sm text-muted">On a day that feels like limbo: here is what you have already done.</p>
                <ProgressReceipt onNavigate={() => close('calm')} />
              </div>
            )}
          </div>
        </section>
        <button type="button" data-keep-open onClick={() => go(1)} aria-label="Next section" className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-sm md:flex">
          ›
        </button>
      </div>

      {/* Always visible */}
      <div data-keep-open className="flex w-full max-w-sm flex-col items-center gap-2">
        {sound.playing && (
          <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm text-ink shadow-sm">
            <span aria-live="off" className="flex items-center gap-1.5"><Icon name="Music" size={14} /> {sound.remaining !== null ? countdownText(sound.remaining) : 'playing'}</span>
            <button type="button" onClick={sound.stopAll} className="min-h-11 px-2 text-muted underline underline-offset-4" aria-label="Stop the sounds">
              Stop
            </button>
          </div>
        )}
        <button type="button" onClick={leave} autoFocus className="min-h-12 w-full rounded-full bg-accent px-10 py-2 text-lg font-semibold text-accent-ink shadow-lg md:min-h-14">
          I'm okay now
        </button>
      </div>
    </div>
  );
}

function EditLink({ onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="mt-2 min-h-11 px-2 text-sm text-muted underline underline-offset-4 hover:text-ink">
      ✎ {children}
    </button>
  );
}

function Empty({ onClick, children }) {
  return (
    <div className="text-center">
      <p className="text-muted">{children}</p>
      <EditLink onClick={onClick}>Add your own</EditLink>
    </div>
  );
}
