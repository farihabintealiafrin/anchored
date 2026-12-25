// The Private Journal's unlocked state. Lives in memory only: the key and the readable
// entries vanish on lock, on sign-out, when the tab is hidden, and after the idle timer.
import { create } from 'zustand';
import { useStore } from './index.js';
import { patchRecord } from './records.js';
import { createVault, openVault, encryptJson, decryptJson, importAesKey, unlockWithPasskey } from '../lib/vaultCrypto.js';
import { dayKey } from '../lib/dates.js';

const empty = { status: 'locked', key: null, bytes: null, entries: {}, versions: {}, lastActive: 0 };

export const useVault = create(() => ({ ...empty }));

export const vaultMetaOf = (collections) => Object.values(collections.vaultMeta || {}).find((m) => !m.deletedAt && m.salt) || null;
const metaNow = () => vaultMetaOf(useStore.getState().collections);
const records = (withRemoved = false) => Object.values(useStore.getState().collections.vault || {}).filter((r) => withRemoved || !r.deletedAt);

/** Decrypts every live vault record not already read (or changed since). */
export async function refreshVault() {
  const { key, versions, entries } = useVault.getState();
  if (!key) return;
  const nextEntries = { ...entries };
  const nextVersions = { ...versions };
  const liveIds = new Set();
  for (const r of records()) {
    liveIds.add(r.id);
    if (versions[r.id] === r.updatedAt) continue;
    try {
      nextEntries[r.id] = { ...(await decryptJson(key, r)), id: r.id };
      nextVersions[r.id] = r.updatedAt;
    } catch {
      nextEntries[r.id] = { id: r.id, unreadable: true };
    }
  }
  for (const id of Object.keys(nextEntries)) if (!liveIds.has(id)) delete nextEntries[id];
  if (useVault.getState().key === key) useVault.setState({ entries: nextEntries, versions: nextVersions });
}

async function opened(result) {
  if (!result) return false;
  useVault.setState({ ...empty, status: 'unlocked', key: result.key, bytes: result.bytes, lastActive: Date.now() });
  await refreshVault();
  // Unlocking takes a moment. If she left the app meanwhile, it locks again straight away.
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') lockVault();
  return true;
}

export async function setupVault(passphrase) {
  // Never start a second journal over one she already has on another device.
  await useStore.getState().settled();
  if (metaNow()) return false;
  const { meta, key, bytes } = await createVault(passphrase);
  useStore.getState().setSingleton('vaultMeta', { ...meta, passkeys: [], createdOn: dayKey() });
  return opened({ key, bytes });
}

export async function unlockVault(passphrase) {
  const meta = metaNow();
  if (!meta) return false;
  return opened(await openVault(passphrase, meta));
}

export async function unlockVaultWithPasskey() {
  const meta = metaNow();
  if (!meta?.passkeys?.length) return false;
  return opened(await unlockWithPasskey(meta.passkeys, meta));
}

export function lockVault() {
  useVault.setState({ ...empty });
}

export const touchVault = () => useVault.getState().key && useVault.setState({ lastActive: Date.now() });

/** Encrypts and saves one private item. Returns its id. */
export async function saveVaultEntry(plain, id = null) {
  const { key } = useVault.getState();
  if (!key) throw new Error('The Private Journal is locked.');
  const { id: _drop, unreadable: _u, ...body } = plain;
  const payload = { ...body, savedAt: new Date().toISOString() };
  const sealed = await encryptJson(key, payload);
  const s = useStore.getState();
  const rec = id && s.collections.vault?.[id] ? s.update('vault', id, { ...sealed, v: 1 }) : s.add('vault', { ...sealed, v: 1 });
  useVault.setState((v) => ({ entries: { ...v.entries, [rec.id]: { ...payload, id: rec.id } }, versions: { ...v.versions, [rec.id]: rec.updatedAt }, lastActive: Date.now() }));
  return rec.id;
}

export function removeVaultEntry(id) {
  useStore.getState().remove('vault', id, { label: 'Removed from the Private Journal' });
  useVault.setState((v) => {
    const entries = { ...v.entries };
    delete entries[id];
    return { entries };
  });
}

/** Re-encrypts everything with a new passphrase, reporting progress from 0 to 1. */
export async function changePassphrase(current, next, onProgress = () => {}) {
  const meta = metaNow();
  const old = await openVault(current, meta);
  if (!old) return false;
  const fresh = await createVault(next);
  const all = records(true);
  const s = useStore.getState();
  const writes = [];
  for (let i = 0; i < all.length; i++) {
    const r = all[i];
    try {
      const plain = await decryptJson(old.key, r);
      writes.push(patchRecord(r, { ...(await encryptJson(fresh.key, plain)), v: 1 }));
    } catch {
      /* an unreadable record stays as it is */
    }
    onProgress((i + 1) / Math.max(1, all.length));
  }
  // Passkeys wrapped the old key, so they are cleared; she can add them again.
  // Everything is saved in one go: closing the app halfway can never leave some entries
  // under the new passphrase and the rest under the old one.
  writes.push(patchRecord(meta, { ...fresh.meta, passkeys: [], changedOn: dayKey() }));
  s.commitMany(writes);
  onProgress(1);
  return opened({ key: fresh.key, bytes: fresh.bytes });
}

export { importAesKey };
