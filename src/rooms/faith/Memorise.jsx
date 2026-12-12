import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '../../components/ui/Card.jsx';
import Fold from '../../components/ui/Fold.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { isLive } from '../../store/records.js';
import { HIFZ_RHYTHMS } from '../../data/seed/memorise.js';
import { hifzDay, hifzPieces, revisionPick, memoryProgress, HIFZ_STAGES } from '../../store/selectors/faith.js';
import { useFaith, SectionTitle, Arabic, Verify, chipClass } from './shared.jsx';

const s = () => useStore.getState();
const saveHifz = (settings, patch) => s().setSingleton('settings', { hifz: { ...(settings.hifz || {}), ...patch } });
const pieceLabel = (p) => [p.surah, p.ayahs && `ayah ${p.ayahs}`].filter(Boolean).join(', ') || p.title || 'A piece';

/** The rhythm card: what today is for, in her chosen rhythm. Also shown on Faith → Today. */
export function HifzToday({ compact = false }) {
  const { collections, settings, today } = useFaith();
  const day = hifzDay(settings.hifz || {}, today);
  const pick = useMemo(() => revisionPick(collections, today), [collections, today]);
  const started = !!settings.hifz?.startedOn;
  const rhythm = HIFZ_RHYTHMS[day.rhythm];
  if (!started) {
    return (
      <Card>
        <SectionTitle icon="BookOpen" sub="Small and steady: a little that you keep beats a lot that slips away.">
          Memorising the Quran
        </SectionTitle>
        <p className="mb-3 text-sm">Choose a rhythm to begin. You can switch any time.</p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(HIFZ_RHYTHMS).map(([k, r]) => (
            <Button key={k} variant="soft" onClick={() => saveHifz(settings, { rhythm: k, startedOn: today })}>
              {r.label}
            </Button>
          ))}
        </div>
      </Card>
    );
  }
  return (
    <Card>
      <SectionTitle icon="BookOpen" sub={`${rhythm.label} · day ${day.dayInCycle} of ${day.cycle}`}>
        {day.kind === 'new' ? 'Today: learn something new' : 'Today: revise and perfect'}
      </SectionTitle>
      {day.kind === 'new' ? (
        <p className="text-sm">Learn {rhythm.newWord}. Read it slowly with its meaning, then say it from memory three times.</p>
      ) : (
        <p className="text-sm">
          {pick ? (
            <>
              Revise <strong>{pieceLabel(pick)}</strong> until it feels smooth.
            </>
          ) : (
            'Revise what you learned last, until it feels smooth.'
          )}{' '}
          Something new comes {day.nextNewIn === 1 ? 'tomorrow' : `in ${day.nextNewIn} days`}.
        </p>
      )}
      {!compact && pick && day.kind === 'revise' && (
        <Button variant="soft" className="mt-3" onClick={() => s().update('hifzPiece', pick.id, { revisions: [...(pick.revisions || []), today] })}>
          <Icon name="Check" size={16} /> I revised it
        </Button>
      )}
      {!compact && day.rhythm === 'everyOther' && (
        <button type="button" className="mt-2 block min-h-11 text-sm underline underline-offset-4" onClick={() => saveHifz(settings, { rhythm: 'gentle', startedOn: today })}>
          Feeling like too much? Switch to one short piece every three days.
        </button>
      )}
      {compact && (
        <>
          <p className="mt-2 text-xs text-muted">Missed a day? Rest is part of the rhythm. Pick up wherever you are.</p>
          <Link to="/faith/memorise" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-semibold hover:bg-line">
            <Icon name="ListChecks" size={16} /> Memorise: pieces, 99 Names, prayer
          </Link>
        </>
      )}
    </Card>
  );
}

function NewPiece() {
  const { today } = useFaith();
  const [d, setD] = useState({ surah: '', ayahs: '', note: '' });
  return (
    <form
      className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.surah.trim() && !d.ayahs.trim()) return;
        s().add('hifzPiece', { surah: d.surah.trim(), ayahs: d.ayahs.trim(), note: d.note.trim(), startedOn: today, stage: 'Learning', revisions: [] });
        setD({ surah: '', ayahs: '', note: '' });
      }}
    >
      <label className="flex flex-col gap-1 text-xs font-semibold">
        Surah (or a du‘a)
        <input className={inputClass} placeholder="e.g. Al-Mulk" value={d.surah} onChange={(e) => setD({ ...d, surah: e.target.value })} />
      </label>
      <label className="flex flex-col gap-1 text-xs font-semibold">
        Ayah(s)
        <input className={inputClass} placeholder="e.g. 1 or 1–3" value={d.ayahs} onChange={(e) => setD({ ...d, ayahs: e.target.value })} />
      </label>
      <Button type="submit" className="self-end" disabled={!d.surah.trim() && !d.ayahs.trim()}>
        <Icon name="Plus" size={16} /> I learned it
      </Button>
    </form>
  );
}

function Pieces() {
  const { collections, today } = useFaith();
  const list = useMemo(() => hifzPieces(collections, today), [collections, today]);
  return (
    <Fold
      name="faith-memorise-pieces"
      icon="ListChecks"
      title="Your memorised pieces"
      sub="Each piece moves from Learning to Perfecting to Solid. Revising counts as much as learning."
      summary={list.length ? `${list.length} ${list.length === 1 ? 'piece' : 'pieces'} kept. Tap to open.` : 'Nothing here yet. Tap to add your first piece.'}
    >
      <NewPiece />
      {!list.length && <p className="mt-3 text-sm text-muted">Nothing here yet. Your first ayah will sit here, waiting to be revised.</p>}
      <ul className="mt-3 flex flex-col gap-2">
        {list.map((p) => {
          const revisedToday = (p.revisions || []).includes(today);
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-surface-2 p-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{pieceLabel(p)}</p>
                <p className="text-xs text-muted">
                  Learned {p.startedOn} · revised {(p.revisions || []).length} {(p.revisions || []).length === 1 ? 'time' : 'times'}
                  {p.sinceRevised ? ` · last ${p.sinceRevised} ${p.sinceRevised === 1 ? 'day' : 'days'} ago` : ''}
                </p>
              </div>
              <label className="sr-only" htmlFor={`stage-${p.id}`}>
                Stage of {pieceLabel(p)}
              </label>
              <select id={`stage-${p.id}`} className={`${inputClass} !w-auto text-sm`} value={p.stage || 'Learning'} onChange={(e) => s().update('hifzPiece', p.id, { stage: e.target.value })}>
                {HIFZ_STAGES.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <Button variant={revisedToday ? 'primary' : 'soft'} aria-pressed={revisedToday} disabled={revisedToday} onClick={() => s().update('hifzPiece', p.id, { revisions: [...(p.revisions || []), today] })}>
                <Icon name="Check" size={16} /> {revisedToday ? 'Revised today' : 'Revised'}
              </Button>
              <button type="button" aria-label={`Remove ${pieceLabel(p)}`} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted hover:bg-line" onClick={() => s().remove('hifzPiece', p.id, { label: 'Piece removed' })}>
                <Icon name="X" size={16} />
              </button>
            </li>
          );
        })}
      </ul>
      <Verify source="Check each ayah against a mushaf or Quran.com as you learn it" />
    </Fold>
  );
}

/** A Name with a long transliteration or meaning gets two columns, so no gap is left beside it. */
export const isLongName = (n) => `${n.transliteration || ''}`.length > 16 || `${n.meaning || ''}`.length > 40 || `${n.arabic || ''}`.length > 20;

function Names() {
  const { collections } = useFaith();
  const [show, setShow] = useState('todo');
  const all = useMemo(() => Object.values(collections.memoryItem || {}).filter((i) => isLive(i) && i.kind === 'name').sort((a, b) => a.order - b.order), [collections]);
  const done = all.filter((n) => n.memorised).length;
  const next = all.find((n) => !n.memorised);
  const list = show === 'todo' ? all.filter((n) => !n.memorised) : show === 'done' ? all.filter((n) => n.memorised) : all;
  return (
    <Fold
      name="faith-memorise-names"
      icon="Sparkles"
      title="The 99 Names of Allah"
      defaultOpen={false}
      sub={`${done} of ${all.length || 99} memorised. A few at a time, with their meanings.`}
      summary={`${done} of ${all.length || 99} memorised${next ? `. Next: ${next.transliteration}` : ''}.`}
    >
      <div className="mb-3 h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={all.length || 99} aria-label="Names memorised">
        <div className="h-full rounded-full bg-accent" style={{ width: `${all.length ? (done / all.length) * 100 : 0}%` }} />
      </div>
      {next && (
        <p className="mb-3 text-sm">
          Next: <strong>{next.order}. {next.transliteration}</strong>, {next.meaning}.
        </p>
      )}
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Which names to show">
        {[
          ['todo', 'Still to learn'],
          ['done', 'Memorised'],
          ['all', 'All 99'],
        ].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={show === k} className={chipClass(show === k)} onClick={() => setShow(k)}>
            {l}
          </button>
        ))}
      </div>
      {!all.length && <p className="text-sm text-muted">The list is on its way. Reload the page if it doesn't appear.</p>}
      <ul className="grid grid-flow-row-dense gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((n) => (
          <li key={n.id} className={isLongName(n) ? 'sm:col-span-2' : ''} data-long={isLongName(n) || undefined}>
            <label className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl p-3 ${n.memorised ? 'bg-surface-2' : 'border border-line'}`}>
              <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--accent)]" checked={!!n.memorised} onChange={(e) => s().update('memoryItem', n.id, { memorised: e.target.checked })} />
              <span className="w-6 shrink-0 text-xs text-muted">{n.order}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{n.transliteration}</span>
                <span className="block text-xs text-muted">{n.meaning}</span>
              </span>
              <Arabic className="text-xl">{n.arabic}</Arabic>
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-3">
        <Verify source="Lists of the Names differ slightly between narrations; this is the commonly taught one (after Tirmidhi)" />
      </div>
    </Fold>
  );
}

function SalahRecitations() {
  const { collections } = useFaith();
  const all = useMemo(() => Object.values(collections.memoryItem || {}).filter((i) => isLive(i) && i.kind === 'salah').sort((a, b) => a.order - b.order), [collections]);
  const p = memoryProgress(collections).salah;
  return (
    <Fold
      name="faith-memorise-salah"
      icon="HandHeart"
      title="What you say in every prayer"
      defaultOpen={false}
      sub={`Recited well: ${p.recited} of ${p.total} · Meaning known: ${p.understood} of ${p.total}`}
    >
      <p className="mb-3 text-sm">Perfect each one, then learn what it means, so every prayer is a conversation you understand.</p>
      <ul className="flex flex-col gap-2">
        {all.map((x) => (
          <li key={x.id} className="rounded-2xl bg-surface-2 p-3">
            <p className="font-semibold">
              {x.order}. {x.title}
            </p>
            <p className="text-sm italic">{x.transliteration}</p>
            <p className="text-sm text-muted">{x.meaning}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" aria-pressed={!!x.recited} className={chipClass(!!x.recited)} onClick={() => s().update('memoryItem', x.id, { recited: !x.recited })}>
                {x.recited && <Icon name="Check" size={14} className="mr-1" />}I recite it well
              </button>
              <button type="button" aria-pressed={!!x.understood} className={chipClass(!!x.understood)} onClick={() => s().update('memoryItem', x.id, { understood: !x.understood })}>
                {x.understood && <Icon name="Check" size={14} className="mr-1" />}I know its meaning
              </button>
            </div>
            <label className="mt-2 flex flex-col gap-1 text-xs font-semibold">
              Notes (what to fix, a teacher's tip)
              <input className={`${inputClass} text-sm`} defaultValue={x.notes || ''} onBlur={(e) => e.target.value !== (x.notes || '') && s().update('memoryItem', x.id, { notes: e.target.value })} />
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-3">
        <Verify source="Wording differs a little between schools; check with a teacher or a trusted book" />
      </div>
    </Fold>
  );
}

export default function Memorise() {
  return (
    <div className="flex flex-col gap-4">
      <HifzToday />
      <Pieces />
      <Names />
      <SalahRecitations />
    </div>
  );
}
