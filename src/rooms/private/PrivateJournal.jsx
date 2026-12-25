import { useMemo, useState } from 'react';
import { FoldHeading } from '../../components/ui/Fold.jsx';
import Fuse from 'fuse.js';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { Icon, RoomHeading } from '../../components/ui/RoomIcon.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { useStore } from '../../store/index.js';
import { useCollections, useToday } from '../../store/useDerived.js';
import { useSettings } from '../../store/hooks.js';
import { useVault, vaultMetaOf, setupVault, unlockVault, unlockVaultWithPasskey, lockVault, saveVaultEntry, removeVaultEntry, changePassphrase } from '../../store/vault.js';
import { passphraseHint, passkeySupported, addPasskey } from '../../lib/vaultCrypto.js';
import { ARCHIVE_THEMES } from '../../data/seed/heart.js';
import { words } from '../../store/selectors/heart.js';
import { chip } from '../mind/shared.jsx';
import ImageAttach from '../../components/ui/ImageAttach.jsx';
import RichEditor from '../../components/ui/RichEditor.jsx';

export const WARNING = 'No one — not even you with help — can recover these entries without this passphrase. Write it on paper and keep it somewhere safe.';

function Passphrase({ id, label, value, onChange, autoFocus, autoComplete = 'current-password' }) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="flex gap-2">
        <input id={id} type={show ? 'text' : 'password'} autoComplete={autoComplete} autoFocus={autoFocus} spellCheck={false} className={`${inputClass} min-w-0 flex-1`} value={value} onChange={(e) => onChange(e.target.value)} />
        <button type="button" onClick={() => setShow(!show)} aria-pressed={show} className="min-h-11 rounded-full px-3 text-sm underline underline-offset-4">
          {show ? 'Hide' : 'Show'}
        </button>
      </div>
    </div>
  );
}

function Setup() {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const hint = passphraseHint(a);
  const ready = hint.ok && a === b && ok;
  return (
    <Card className="max-w-2xl">
      <h2 className="flex items-center gap-2 font-heading text-2xl">
        <Icon name="Lock" size={20} className="text-accent" /> Set up your Private Journal
      </h2>
      <p className="mt-2 text-sm">
        Everything here is locked on this device with a passphrase only you know, before it is saved or synced. Anchored, Supabase and GitHub only ever see scrambled text.
      </p>
      <p className="mt-3 rounded-2xl bg-surface-2 p-3 text-sm font-semibold">{WARNING}</p>
      <form
        className="mt-4 flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ready) return;
          setBusy(true);
          const made = await setupVault(a);
          setBusy(false);
          toast({ message: made ? 'Your Private Journal is ready, and it is open now.' : 'You already have a Private Journal from another device. Its own passphrase opens it.' });
        }}
      >
        <Passphrase id="pp-new" label="Passphrase" value={a} onChange={setA} autoFocus autoComplete="new-password" />
        <p className="text-xs text-muted">{a ? hint.text : 'Four ordinary words you will remember, with spaces, work well.'}</p>
        <Passphrase id="pp-again" label="Type it again" value={b} onChange={setB} autoComplete="new-password" />
        {b && a !== b && <p className="text-xs">These two don't match yet.</p>}
        <label className="flex min-h-11 items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--accent)]" checked={ok} onChange={(e) => setOk(e.target.checked)} />
          I've written it down somewhere safe, and I understand it can't be recovered.
        </label>
        <Button type="submit" disabled={!ready || busy} className="self-start">
          {busy ? 'Locking it safely…' : 'Create my Private Journal'}
        </Button>
      </form>
    </Card>
  );
}

function Unlock({ meta }) {
  const [p, setP] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const canPasskey = passkeySupported() && meta.passkeys?.length > 0;
  return (
    <Card className="max-w-xl">
      <h2 className="flex items-center gap-2 font-heading text-2xl">
        <Icon name="Lock" size={20} className="text-accent" /> Locked
      </h2>
      <p className="mt-1 text-sm text-muted">Your entries stay scrambled until you open them here.</p>
      <form
        className="mt-4 flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMsg('');
          const ok = await unlockVault(p);
          setBusy(false);
          setP('');
          if (!ok) setMsg("That passphrase didn't open it. Take your time and try again.");
        }}
      >
        <Passphrase id="pp-unlock" label="Passphrase" value={p} onChange={setP} autoFocus />
        {msg && <p className="text-sm">{msg}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!p || busy}>
            {busy ? 'Opening…' : 'Unlock'}
          </Button>
          {canPasskey && (
            <Button
              variant="soft"
              onClick={async () => {
                try {
                  if (!(await unlockVaultWithPasskey())) setMsg("The passkey didn't open it. Your passphrase still works.");
                } catch {
                  setMsg('The passkey was cancelled. Your passphrase still works.');
                }
              }}
            >
              <Icon name="ShieldCheck" size={16} /> Use my passkey
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}

const KINDS = [
  ['all', 'Everything'],
  ['journal', 'Journal'],
  ['archive', 'Archive'],
  ['letter', 'Letters'],
];
const blank = (today) => ({ kind: 'journal', date: today, title: '', body: '', mood: '', themes: [], images: [] });

function Editor({ entry, onClose }) {
  const { archiveThemes } = useSettings();
  const [d, setD] = useState(entry);
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }));
  const [busy, setBusy] = useState(false);
  const themes = [...new Set([...(archiveThemes || ARCHIVE_THEMES), ...(d.themes || [])])];
  return (
    <Card>
      <button type="button" onClick={onClose} className="mb-2 flex min-h-11 items-center gap-1 text-sm font-semibold">
        <Icon name="ChevronLeft" size={16} /> Private Journal
      </button>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Date
          <input type="date" className={inputClass} value={d.date || ''} onChange={(e) => setD((x) => ({ ...x, date: e.target.value, dateGuessed: false }))} />
          {d.dateGuessed && <span className="text-xs font-normal text-muted">Date guessed when it was brought in. Change it if you remember.</span>}
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Mood (optional)
          <select className={inputClass} value={d.mood || ''} onChange={(e) => set('mood', e.target.value)}>
            {['', '1', '2', '3', '4', '5'].map((m) => (
              <option key={m} value={m}>
                {m || '—'}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
          Title
          <input className={inputClass} value={d.title || ''} onChange={(e) => set('title', e.target.value)} />
        </label>
        {d.to !== undefined && (
          <p className="text-sm sm:col-span-2">
            <span className="text-muted">A letter for </span>
            {d.to || 'someone'}
          </p>
        )}
        <div className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
          Writing
          <RichEditor id="vault-writing" label="Private writing" value={d} onChange={({ body, rich }) => setD((x) => ({ ...x, body, rich }))} className="font-normal" />
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-1">
        <span className="text-sm font-semibold">Pictures</span>
        <ImageAttach id="vault-pictures" images={d.images || []} onChange={(list) => set('images', list)} />
        <p className="text-xs text-muted">Pictures are locked with the same passphrase as your words.</p>
      </div>
      <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Themes">
        {themes.map((t) => {
          const on = (d.themes || []).includes(t);
          return (
            <button key={t} type="button" aria-pressed={on} onClick={() => set('themes', on ? d.themes.filter((x) => x !== t) : [...(d.themes || []), t])} className={`${chip(on)} text-xs`}>
              {t}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          disabled={busy || !String(d.body || '').trim()}
          onClick={async () => {
            setBusy(true);
            await saveVaultEntry(d, d.id || null);
            setBusy(false);
            toast({ message: 'Saved, encrypted.' });
            onClose();
          }}
        >
          Save, encrypted
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <span className="text-xs text-muted">{words(d.body)} words</span>
        {d.id && (
          <Button variant="quiet" className="ml-auto" onClick={() => (removeVaultEntry(d.id), onClose())}>
            Remove
          </Button>
        )}
      </div>
    </Card>
  );
}

function RecoverySheet({ meta, onClose }) {
  const print = () => {
    document.body.classList.add('printing-sheet');
    window.print();
    setTimeout(() => document.body.classList.remove('printing-sheet'), 500);
  };
  return (
    <Modal open onClose={onClose} title="Recovery sheet" variant="sheet">
      <div className="print-sheet flex flex-col gap-2 text-sm">
        <h2 className="font-heading text-2xl">Anchored · Private Journal</h2>
        <p>Set up on {meta.createdOn || 'this device'}{meta.changedOn ? `, passphrase last changed ${meta.changedOn}` : ''}.</p>
        <p>{WARNING}</p>
        <p>This sheet does not contain the passphrase, on purpose. Keep the passphrase itself somewhere separate and safe, such as a notebook at home.</p>
        <p>To open the journal: go to Private Journal in Anchored, sign in with your two-step code as usual, then type the passphrase.</p>
        <p>Encryption: {meta.kdf || 'PBKDF2-SHA-256'} with {Number(meta.iterations).toLocaleString('en-US')} rounds, then {meta.cipher || 'AES-GCM-256'}, all on your device.</p>
      </div>
      <div className="mt-4 flex gap-2">
        <Button onClick={print}>Print</Button>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  );
}

function VaultSettings({ meta }) {
  const settings = useSettings();
  const [cur, setCur] = useState('');
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [progress, setProgress] = useState(null);
  const [msg, setMsg] = useState('');
  const [sheet, setSheet] = useState(false);
  const bytes = useVault((v) => v.bytes);
  const save = (patch) => useStore.getState().setSingleton('settings', patch);
  return (
    <Card>
      <FoldHeading wrapClass="">Keeping it safe</FoldHeading>
      <label className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold">
        Lock after
        <input type="number" min={1} max={120} inputMode="numeric" className={`${inputClass} !w-20`} defaultValue={settings.autoLockMinutes} onBlur={(e) => save({ autoLockMinutes: Math.min(120, Math.max(1, Number(e.target.value) || 5)) })} />
        minutes without a tap. It also locks when you leave the app or sign out.
      </label>
      <form
        className="mt-4 flex flex-col gap-3 border-t border-line pt-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!passphraseHint(a).ok || a !== b) return;
          setMsg('');
          setProgress(0);
          const ok = await changePassphrase(cur, a, setProgress);
          setProgress(null);
          setCur('');
          setA('');
          setB('');
          setMsg(ok ? 'Changed. Everything is now locked with the new passphrase.' : "The current passphrase didn't match, so nothing changed.");
        }}
      >
        <p className="text-sm font-semibold">Change the passphrase</p>
        <Passphrase id="pp-cur" label="Current passphrase" value={cur} onChange={setCur} />
        <Passphrase id="pp-next" label="New passphrase" value={a} onChange={setA} autoComplete="new-password" />
        {a && <p className="text-xs text-muted">{passphraseHint(a).text}</p>}
        <Passphrase id="pp-next2" label="New passphrase again" value={b} onChange={setB} autoComplete="new-password" />
        {progress != null && (
          <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label="Re-encrypting" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
            <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${progress * 100}%` }} />
          </div>
        )}
        {msg && <p className="text-sm">{msg}</p>}
        <Button type="submit" variant="soft" className="self-start" disabled={!cur || !passphraseHint(a).ok || a !== b || progress != null}>
          Re-encrypt with the new passphrase
        </Button>
      </form>
      <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4 text-sm">
        <p className="font-semibold">Passkey or fingerprint (optional)</p>
        {passkeySupported() ? (
          <>
            <p className="text-muted">{meta.passkeys?.length ? `${meta.passkeys.length} saved. ` : ''}Where this device supports it, a passkey can open the journal. The passphrase always works too.</p>
            <Button
              variant="soft"
              className="self-start"
              onClick={async () => {
                try {
                  const pk = await addPasskey(bytes);
                  useStore.getState().setSingleton('vaultMeta', { passkeys: [...(meta.passkeys || []), pk] });
                  toast({ message: 'Passkey added.' });
                } catch (e) {
                  toast({ message: e?.message?.includes('passkey') ? e.message : "This device couldn't add a passkey. Your passphrase still works." });
                }
              }}
            >
              <Icon name="ShieldCheck" size={16} /> Add a passkey
            </Button>
            {meta.passkeys?.length > 0 && (
              <Button variant="quiet" className="self-start" onClick={() => useStore.getState().setSingleton('vaultMeta', { passkeys: [] })}>
                Remove saved passkeys
              </Button>
            )}
          </>
        ) : (
          <p className="text-muted">This browser doesn't offer passkeys here. Your passphrase is all you need.</p>
        )}
      </div>
      <div className="mt-4 border-t border-line pt-4">
        <Button variant="ghost" onClick={() => setSheet(true)}>
          <Icon name="FileText" size={16} /> Printable recovery sheet
        </Button>
        <p className="text-xs text-muted">A reminder of how it works. It never contains the passphrase.</p>
      </div>
      {sheet && <RecoverySheet meta={meta} onClose={() => setSheet(false)} />}
    </Card>
  );
}

function Open({ meta }) {
  const today = useToday();
  const { autoLockMinutes } = useSettings();
  const entries = useVault((v) => v.entries);
  const [kind, setKind] = useState('all');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const list = useMemo(() => {
    const all = Object.values(entries)
      .filter((e) => !e.unreadable && (kind === 'all' || e.kind === kind))
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.savedAt).localeCompare(String(a.savedAt)));
    if (!q.trim()) return all;
    return new Fuse(all, { keys: ['title', 'body', 'themes', 'to'], threshold: 0.34, ignoreLocation: true }).search(q.trim()).map((r) => r.item);
  }, [entries, kind, q]);
  const unreadable = Object.values(entries).filter((e) => e.unreadable).length;
  if (editing) return <Editor entry={editing} onClose={() => setEditing(null)} />;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <p className="flex flex-1 items-center gap-2 text-sm">
            <Icon name="ShieldCheck" size={18} className="text-accent" /> Open on this device. It locks itself after {autoLockMinutes || 5} quiet minutes.
          </p>
          <Button variant="soft" onClick={lockVault}>
            <Icon name="Lock" size={16} /> Lock now
          </Button>
          <Button onClick={() => setEditing(blank(today))}>
            <Icon name="PencilLine" size={16} /> Write
          </Button>
        </div>
      </Card>
      <Card>
        <div className="-mx-1 mb-2 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Show">
          {KINDS.map(([v, l]) => (
            <button key={v} type="button" aria-pressed={kind === v} onClick={() => setKind(v)} className={chip(kind === v)}>
              {l}
            </button>
          ))}
        </div>
        <label htmlFor="vault-search" className="sr-only">
          Search the Private Journal
        </label>
        <input id="vault-search" type="search" className={`${inputClass} mb-3`} placeholder="Search only in here" value={q} onChange={(e) => setQ(e.target.value)} />
        {!Object.keys(entries).length && <p className="text-sm text-muted">Nothing here yet. This is the quietest room in the house. Want to write one small thing?</p>}
        {unreadable > 0 && <p className="mb-2 text-xs text-muted">{unreadable} entries couldn't be read with this key. They are kept safe as they are.</p>}
        <ul className="flex flex-col gap-2">
          {list.map((e) => (
            <li key={e.id}>
              <button type="button" onClick={() => setEditing({ themes: [], ...e })} className="flex min-h-11 w-full flex-col items-start gap-0.5 rounded-2xl bg-surface-2 p-3 text-left hover:bg-line">
                <span className="text-xs text-muted">
                  {e.date ? format(parseISO(e.date), 'd MMM yyyy') : ''}{e.dateGuessed ? ' (date guessed)' : ''} · {e.kind === 'archive' ? 'Archive' : e.kind === 'letter' ? 'Letter' : 'Journal'}
                </span>
                {e.title && <span className="font-heading text-lg">{e.title}</span>}
                <span className="line-clamp-2 text-sm">{e.body}</span>
                {(e.images || []).length > 0 && (
                  <span className="flex items-center gap-1 text-xs text-muted">
                    <Icon name="Images" size={12} /> {e.images.length} picture{e.images.length === 1 ? '' : 's'}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </Card>
      <VaultSettings meta={meta} />
    </div>
  );
}

export default function PrivateJournal() {
  const collections = useCollections();
  const meta = vaultMetaOf(collections);
  const unlocked = useVault((v) => v.status === 'unlocked');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <RoomHeading icon="Lock">Private Journal</RoomHeading>
      {!meta ? <Setup /> : unlocked ? <Open meta={meta} /> : <Unlock meta={meta} />}
    </div>
  );
}
