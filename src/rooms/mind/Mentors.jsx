import { useMemo, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Fold from '../../components/ui/Fold.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import {
  MENTOR_CATEGORIES,
  LOR_STATUSES,
  NOTE_KINDS,
  mentorList,
  lorCounts,
  notesFor,
  lastContacted,
  lettersFor,
  followupText,
  sinceText,
} from '../../store/selectors/mentors.js';
import { useMind, Out, IconButton, EditSheet, chip } from './shared.jsx';

const detailFields = [
  { key: 'name', label: 'Name' },
  { key: 'roleAffiliation', label: 'Role & affiliation', placeholder: 'e.g. Associate Professor, Economics' },
  { key: 'category', label: 'Category', type: 'select', options: MENTOR_CATEGORIES },
  { key: 'contact', label: 'Email or LinkedIn' },
  { key: 'lorStatus', label: 'Letter of recommendation', type: 'select', options: LOR_STATUSES },
  { key: 'lastContacted', label: 'Last contacted (your notes move this on by themselves)', type: 'date' },
  { key: 'nextFollowup', label: 'Next follow-up', type: 'date' },
  { key: 'about', label: 'How you know them, what they work on', type: 'textarea', rows: 3 },
];

const BLANK = { new: true, name: '', roleAffiliation: '', category: 'Mentor', contact: '', lorStatus: 'Not applicable', lastContacted: '', nextFollowup: '', about: '' };

/** An email becomes a mail link, a web address opens in a new tab, anything else is plain text. */
function Contact({ value }) {
  const v = String(value || '').trim();
  if (!v) return null;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
    return (
      <a href={`mailto:${v}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold underline underline-offset-4">
        <Icon name="Mail" size={14} /> {v}
      </a>
    );
  if (/^(https?:\/\/|www\.|linkedin\.com)/i.test(v)) return <Out href={/^https?:/i.test(v) ? v : `https://${v}`} className="text-sm">LinkedIn / profile</Out>;
  return <span className="text-sm text-muted">{v}</span>;
}

function LorPill({ status }) {
  const s = status || 'Not applicable';
  const strong = s === 'Agreed' || s === 'Submitted';
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${strong ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`}>{s === 'Not applicable' ? 'No letter' : `LoR: ${s}`}</span>;
}

export default function Mentors() {
  const { collections, today } = useMind();
  const [category, setCategory] = useState('all');
  const [lor, setLor] = useState('all');
  const [showArchived, setShowArchived] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [editing, setEditing] = useState(null);
  const list = useMemo(() => mentorList(collections, today, { category, lor, showArchived }), [collections, today, category, lor, showArchived]);
  const all = useMemo(() => mentorList(collections, today), [collections, today]);
  const counts = useMemo(() => lorCounts(collections), [collections]);
  const open = openId ? collections.mentor?.[openId] : null;
  const soon = all.filter((x) => x.followupIn != null && x.followupIn >= 0 && x.followupIn <= 14).length;

  return (
    <>
      <Fold
        name="mind.mentors"
        icon="Users"
        title="Mentors & referees"
        sub="The people who guide you, and who might write for you. A short, warm note now and then keeps the door open."
        summary={`${all.length} ${all.length === 1 ? 'person' : 'people'}${soon ? ` · ${soon} follow-up${soon === 1 ? '' : 's'} in the next two weeks` : ''}`}
        action={
          <Button variant="soft" onClick={() => setEditing({ ...BLANK })}>
            <Icon name="Plus" size={16} /> Add person
          </Button>
        }
      >
        <div className="-mx-1 mb-2 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Category">
          {['all', ...MENTOR_CATEGORIES].map((c) => (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={chip(category === c)}>
              {c === 'all' ? 'Everyone' : c}
            </button>
          ))}
        </div>
        <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Letter of recommendation status">
          {['all', ...LOR_STATUSES].map((s) => (
            <button key={s} type="button" aria-pressed={lor === s} onClick={() => setLor(s)} className={`${chip(lor === s)} text-xs`}>
              {s === 'all' ? 'Any letter status' : `${s} · ${counts[s] || 0}`}
            </button>
          ))}
        </div>
        {!all.length && <p className="text-sm text-muted">Nothing here yet. Who is one person whose advice you'd like to keep?</p>}
        {all.length > 0 && !list.length && <p className="text-sm text-muted">No one matches these filters.</p>}
        <ul className="grid gap-2 md:grid-cols-2">
          {list.map(({ mentor: m, sinceLast, followupIn }) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => setOpenId(m.id)}
                className={`flex min-h-11 w-full flex-col gap-1 rounded-2xl bg-surface-2 px-4 py-3 text-left hover:bg-line ${m.archived ? 'border border-dashed border-line' : ''}`}
              >
                <span className="flex w-full flex-wrap items-center gap-2">
                  <strong className="min-w-0 flex-1 truncate">{m.name || 'Unnamed'}</strong>
                  <LorPill status={m.lorStatus} />
                </span>
                <span className="text-xs text-muted">{[m.category, m.roleAffiliation].filter(Boolean).join(' · ')}</span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span className="text-muted">{sinceText(sinceLast)}</span>
                  <span className={followupIn != null && followupIn >= 0 && followupIn <= 14 ? 'font-semibold text-accent' : 'text-muted'}>
                    <Icon name="CalendarDays" size={12} className="mr-1 inline" />
                    {followupText(followupIn)}
                    {m.followupReminder && m.nextFollowup && <><Icon name="Bell" size={12} className="ml-1 inline" /><span className="sr-only"> (reminder on)</span></>}
                  </span>
                  {m.archived && <span className="text-muted">Archived</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {all.some((x) => x.mentor.archived) || showArchived ? (
          <label className="mt-2 flex min-h-11 items-center gap-2 text-sm text-muted">
            <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
            Show archived people
          </label>
        ) : null}
      </Fold>
      {open && !open.deletedAt && <MentorDrawer mentor={open} collections={collections} today={today} onClose={() => setOpenId(null)} onEdit={() => setEditing({ ...open })} />}
      <EditSheet
        collection="mentor"
        editing={editing}
        onClose={() => setEditing(null)}
        fields={detailFields}
        title={editing?.new ? 'Add a person' : 'Edit details'}
        removeLabel="Person removed"
        toRecord={(d) => ({ ...d, name: String(d.name || '').trim() })}
        onAdded={(saved) => setOpenId(saved.id)}
      />
    </>
  );
}

function MentorDrawer({ mentor: m, collections, today, onClose, onEdit }) {
  const s = useStore.getState;
  const notes = notesFor(collections, m.id);
  const letters = lettersFor(collections, m.id);
  const last = lastContacted(collections, m);
  const [draft, setDraft] = useState({ id: null, date: today, kind: 'talk', text: '' });
  const set = (patch) => s().update('mentor', m.id, patch);

  const saveNote = (e) => {
    e.preventDefault();
    const text = draft.text.trim();
    if (!text) return;
    if (draft.id) s().update('mentorNote', draft.id, { date: draft.date || today, kind: draft.kind, text });
    else s().add('mentorNote', { mentorId: m.id, date: draft.date || today, kind: draft.kind, text });
    setDraft({ id: null, date: today, kind: 'talk', text: '' });
  };

  return (
    <Modal open onClose={onClose} title={m.name || 'Unnamed'} variant="drawer">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">{[m.category, m.roleAffiliation].filter(Boolean).join(' · ')}</span>
          <Button variant="quiet" className="ml-auto" onClick={onEdit}>
            <Icon name="Pencil" size={14} /> Edit details
          </Button>
        </div>
        <Contact value={m.contact} />
        {m.about && <p className="whitespace-pre-line text-sm">{m.about}</p>}

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Letter of recommendation">
            {(id) => (
              <select id={id} className={inputClass} value={m.lorStatus || 'Not applicable'} onChange={(e) => set({ lorStatus: e.target.value })}>
                {LOR_STATUSES.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Last contacted" hint={notes.length ? 'Moves on by itself when you add a note.' : undefined}>
            {(id) => (
              <div className="flex gap-2">
                <input id={id} type="date" className={inputClass} value={last || ''} onChange={(e) => set({ lastContacted: e.target.value })} />
                <Button variant="soft" className="shrink-0 px-3" onClick={() => set({ lastContacted: today })} aria-label="Contacted today">
                  Today
                </Button>
              </div>
            )}
          </Field>
          <Field label="Next follow-up">
            {(id) => <input id={id} type="date" className={inputClass} value={m.nextFollowup || ''} onChange={(e) => set({ nextFollowup: e.target.value })} />}
          </Field>
          <Field label="Remind me at" hint="On the follow-up date.">
            {(id) => <input id={id} type="time" className={inputClass} value={m.followupTime || '09:00'} onChange={(e) => set({ followupTime: e.target.value })} />}
          </Field>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!m.followupReminder} onChange={(e) => set({ followupReminder: e.target.checked })} />
          Send me a reminder on the next follow-up date
        </label>
        {m.followupReminder && !m.nextFollowup && <p className="-mt-3 text-xs text-muted">Pick a follow-up date and the reminder will ring that morning.</p>}
        {m.followupReminder && m.nextFollowup && <p className="-mt-3 text-xs text-muted">It rings like your other reminders: in the app, and on your phone too if push is on (Settings → Reminders).</p>}

        <section aria-label="Conversation log">
          <h3 className="mb-2 flex items-center gap-2 font-semibold">
            <Icon name="NotebookPen" size={16} className="text-accent" /> Conversation log
          </h3>
          <form onSubmit={saveNote} className="mb-3 flex flex-col gap-2 rounded-2xl border border-line p-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Date">{(id) => <input id={id} type="date" className={inputClass} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />}</Field>
              <Field label="Kind">
                {(id) => (
                  <select id={id} className={inputClass} value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>
                    {NOTE_KINDS.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.label}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            </div>
            <Field label={draft.id ? 'Edit note' : 'What you talked about, their advice, or what you shared'}>
              {(id) => <textarea id={id} rows={3} className={inputClass} value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />}
            </Field>
            <div className="flex gap-2">
              <Button type="submit" disabled={!draft.text.trim()}>
                {draft.id ? 'Save note' : 'Add note'}
              </Button>
              {draft.id && (
                <Button variant="ghost" onClick={() => setDraft({ id: null, date: today, kind: 'talk', text: '' })}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
          {!notes.length && <p className="text-sm text-muted">Nothing here yet. Even one line after a chat helps future you.</p>}
          <ol className="flex flex-col gap-2">
            {notes.map((n) => {
              const kind = NOTE_KINDS.find((k) => k.id === n.kind) || NOTE_KINDS[0];
              return (
                <li key={n.id} className="rounded-2xl bg-surface-2 px-3 py-2 text-sm">
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <Icon name={kind.icon} size={12} />
                    <span>
                      {n.date} · {kind.label}
                    </span>
                    <IconButton icon="Pencil" label="Edit note" className="ml-auto" onClick={() => setDraft({ id: n.id, date: n.date || today, kind: n.kind || 'talk', text: n.text || '' })} />
                    <IconButton icon="Trash2" label="Remove note" onClick={() => s().remove('mentorNote', n.id, { label: 'Note removed' })} />
                  </div>
                  <p className="whitespace-pre-line">{n.text}</p>
                </li>
              );
            })}
          </ol>
        </section>

        <section aria-label="Letters">
          <h3 className="mb-1 flex items-center gap-2 font-semibold">
            <Icon name="MailOpen" size={16} className="text-accent" /> Letters for your applications
          </h3>
          {!letters.length ? (
            <p className="text-sm text-muted">None linked yet. In Master's Compass → Letters of recommendation, pick this person under "From".</p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {letters.map((l) => (
                <li key={l.id}>
                  {l.appNames.length ? l.appNames.join(', ') : 'No application linked'} · {l.received ? 'received' : l.askedOn ? `asked ${l.askedOn}` : 'not asked yet'}
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          <Button variant="soft" onClick={() => set({ archived: !m.archived })}>
            <Icon name={m.archived ? 'ArchiveRestore' : 'Archive'} size={16} /> {m.archived ? 'Bring back' : 'Archive'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
