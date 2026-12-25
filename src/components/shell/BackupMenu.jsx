import { useState } from 'react';
import Modal from '../ui/Modal.jsx';
import Button from '../ui/Button.jsx';
import { useUi } from './uiStore.js';
import { useStore } from '../../store/index.js';
import { buildExport, backupFilename, parseBackup, adoptBackup, planImport, buildCsvs } from '../../lib/backup.js';
import { downloadText } from '../../lib/download.js';
import { daysAgo } from '../../lib/dates.js';
import { toast } from '../ui/toastStore.js';
import { lockVault } from '../../store/vault.js';

/** Backup: export everything, import with a preview first, CSVs per module. */
export default function BackupMenu() {
  const backup = useUi((s) => s.backup);
  const close = useUi((s) => s.close);
  const lastBackupAt = useStore((s) => s.lastBackupAt);
  const [plan, setPlan] = useState(null);
  const [mode, setMode] = useState('merge');
  const [incoming, setIncoming] = useState(null);
  const [error, setError] = useState('');
  const [skipped, setSkipped] = useState(0);
  const days = daysAgo(lastBackupAt);

  function exportJson() {
    const data = buildExport(useStore.getState().collections);
    downloadText(backupFilename(), JSON.stringify(data, null, 2));
    useStore.getState().markBackedUp();
    toast({ message: 'Backup saved to your device. Keep it somewhere safe.' });
  }

  function exportCsvs() {
    const files = buildCsvs(useStore.getState().collections);
    if (!files.length) return toast({ message: 'Nothing to export yet.' });
    files.forEach((f, i) => setTimeout(() => downloadText(f.filename, f.text, 'text/csv'), i * 300));
  }

  async function pickFile(e) {
    setError('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = parseBackup(await file.text());
      const mine = adoptBackup(parsed.collections, useStore.getState().userId);
      setSkipped(parsed.skipped);
      setIncoming(mine);
      setPlan(planImport(useStore.getState().collections, mine, mode));
    } catch (err) {
      setError(err.message);
    }
  }

  function changeMode(m) {
    setMode(m);
    if (incoming) setPlan(planImport(useStore.getState().collections, incoming, m));
  }

  function applyImport() {
    // Worked out again at this moment, in case something changed while she read the preview.
    const { writes } = planImport(useStore.getState().collections, incoming, mode);
    if (writes.some((r) => r.collection === 'vaultMeta')) lockVault();
    useStore.getState().commitMany(writes);
    toast({ message: `Imported. ${writes.length} items brought in.` });
    setPlan(null);
    setIncoming(null);
    close('backup');
  }

  return (
    <Modal open={backup} onClose={() => close('backup')} title="Backup" wide>
      <p className="mb-4 text-sm text-muted">
        {days === null
          ? "You haven't saved a backup on this device yet. It only takes a moment."
          : days === 0
            ? 'Last backup: today. Lovely.'
            : `Last backup: ${days} day${days === 1 ? '' : 's'} ago.`}{' '}
        Private Journal entries stay encrypted inside every backup.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={exportJson}>Export full backup (JSON)</Button>
        <Button variant="soft" onClick={exportCsvs}>
          Export CSVs
        </Button>
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-surface-2 px-5 font-semibold text-ink hover:bg-line">
          Import a backup…
          <input type="file" accept="application/json,.json" className="sr-only" onChange={pickFile} />
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-surface-2 p-3 text-sm">
          {error}
        </p>
      )}
      {plan && (
        <div className="mt-6">
          <h3 className="font-heading text-xl">Before anything changes, here's what this file would do</h3>
          <fieldset className="mt-2 flex flex-wrap gap-4 text-sm">
            <legend className="sr-only">Import mode</legend>
            <label className="flex items-center gap-2">
              <input type="radio" checked={mode === 'merge'} onChange={() => changeMode('merge')} /> Merge (keep the newer of each item)
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" checked={mode === 'replace'} onChange={() => changeMode('replace')} /> Replace (match the file exactly)
            </label>
          </fieldset>
          {mode === 'replace' && (
            <p className="mt-2 text-sm text-muted">Anything not in the file moves to “Recently removed” for 30 days. Nothing is wiped.</p>
          )}
          {plan.otherPassphrase > 0 && (
            <p role="note" className="mt-2 rounded-xl bg-surface-2 p-3 text-sm">
              {plan.otherPassphrase} Private Journal {plan.otherPassphrase === 1 ? 'entry' : 'entries'} in this file {plan.otherPassphrase === 1 ? 'was' : 'were'} locked with a different passphrase, so {plan.otherPassphrase === 1 ? 'it stays' : 'they stay'} in the file. Keep the file safe.
            </p>
          )}
          {plan.changesPassphrase && (
            <p role="note" className="mt-2 rounded-xl bg-surface-2 p-3 text-sm">
              After this, your Private Journal opens with the passphrase it had when this file was saved.
              {mode === 'replace' && ' Anything written in it since then could no longer be opened, so save a fresh backup first.'}
            </p>
          )}
          {skipped > 0 && <p className="mt-2 text-sm text-muted">{skipped} {skipped === 1 ? 'item' : 'items'} in this file couldn't be read and will be left out.</p>}
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-muted">
                  <th className="py-1 pr-3">What</th>
                  <th className="pr-3">New</th>
                  <th className="pr-3">Updated</th>
                  <th className="pr-3">Same</th>
                  <th>Removed</th>
                </tr>
              </thead>
              <tbody>
                {plan.summary.map((r) => (
                  <tr key={r.collection} className="border-t border-line">
                    <td className="py-1 pr-3">{r.label}</td>
                    <td className="pr-3">{r.added}</td>
                    <td className="pr-3">{r.updated}</td>
                    <td className="pr-3">{r.unchanged}</td>
                    <td>{r.removed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex gap-2">
            <Button onClick={applyImport} disabled={!plan.writes.length}>
              {plan.writes.length ? 'Import these' : 'Nothing new to import'}
            </Button>
            <Button variant="ghost" onClick={() => setPlan(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
