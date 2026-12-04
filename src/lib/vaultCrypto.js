// Private Journal encryption, all on this device (Web Crypto).
// Passphrase → PBKDF2-SHA-256 (600,000 iterations, random 16-byte salt) → AES-GCM 256.
// Every entry gets its own random 12-byte IV. The passphrase is never stored or sent.

export const ITERATIONS = 600000;
export const VERIFY_TEXT = 'anchored-vault-check';

const subtle = () => globalThis.crypto.subtle;
const enc = new TextEncoder();
const dec = new TextDecoder();

export function toB64(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s);
}

export function fromB64(text) {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

export const randomBytes = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));

/** The 32 raw key bytes for this passphrase and salt. Kept only in memory. */
export async function deriveKeyBytes(passphrase, salt, iterations = ITERATIONS) {
  const base = await subtle().importKey('raw', enc.encode(passphrase.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await subtle().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, 256);
  return new Uint8Array(bits);
}

export function importAesKey(bytes) {
  return subtle().importKey('raw', bytes, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function encryptJson(key, value) {
  const iv = randomBytes(12);
  const data = await subtle().encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(value)));
  return { iv: toB64(iv), ciphertext: toB64(data) };
}

export async function decryptJson(key, { iv, ciphertext }) {
  const data = await subtle().decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, key, fromB64(ciphertext));
  return JSON.parse(dec.decode(data));
}

/** A new vault: a random salt and an encrypted check value, so a wrong passphrase is caught gently. */
export async function createVault(passphrase, iterations = ITERATIONS) {
  const salt = randomBytes(16);
  const bytes = await deriveKeyBytes(passphrase, salt, iterations);
  const key = await importAesKey(bytes);
  const verifier = await encryptJson(key, VERIFY_TEXT);
  return { meta: { salt: toB64(salt), iterations, verifier, kdf: 'PBKDF2-SHA-256', cipher: 'AES-GCM-256' }, key, bytes };
}

/** Returns the key, or null if the passphrase doesn't open this vault. */
export async function openVault(passphrase, meta) {
  const bytes = await deriveKeyBytes(passphrase, fromB64(meta.salt), meta.iterations || ITERATIONS);
  const key = await importAesKey(bytes);
  try {
    return (await decryptJson(key, meta.verifier)) === VERIFY_TEXT ? { key, bytes } : null;
  } catch {
    return null;
  }
}

/** A rough, kind strength hint. Long passphrases of ordinary words are best. */
export function passphraseHint(p) {
  const words = p.trim().split(/\s+/).filter(Boolean).length;
  if (p.length >= 20 || words >= 4) return { ok: true, text: 'Strong. A long phrase is the best kind.' };
  if (p.length >= 12) return { ok: true, text: 'Good. A few more words would make it stronger.' };
  return { ok: false, text: 'Use at least 12 characters. Four ordinary words you will remember work well.' };
}

// ---------- Optional: unlock with a passkey (WebAuthn PRF), where the browser supports it ----------

export const passkeySupported = () => typeof window !== 'undefined' && !!window.PublicKeyCredential && !!navigator.credentials?.create;

async function prfKey(prfOutput) {
  const base = await subtle().importKey('raw', prfOutput, 'HKDF', false, ['deriveKey']);
  return subtle().deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('anchored-passkey'), info: enc.encode('wrap') }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/** Registers a passkey and wraps the vault key with its PRF output. Returns what to keep in vaultMeta. */
export async function addPasskey(keyBytes, { rpName = 'Anchored', userName = 'Private Journal' } = {}) {
  const prfSalt = randomBytes(32);
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(32),
      rp: { name: rpName },
      user: { id: randomBytes(16), name: userName, displayName: userName },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { userVerification: 'required', residentKey: 'preferred' },
      extensions: { prf: { eval: { first: prfSalt } } },
    },
  });
  let out = cred.getClientExtensionResults()?.prf?.results?.first;
  if (!out) {
    // Some browsers only give the PRF result on sign-in, not on creation.
    out = await prfFor(cred.rawId, prfSalt);
  }
  if (!out) throw new Error('This device does not support unlocking with a passkey yet. Your passphrase still works.');
  const wrapKey = await prfKey(out);
  return { id: toB64(cred.rawId), salt: toB64(prfSalt), wrapped: await encryptJson(wrapKey, toB64(keyBytes)), addedAt: new Date().toISOString() };
}

async function prfFor(rawId, prfSalt) {
  const a = await navigator.credentials.get({
    publicKey: { challenge: randomBytes(32), allowCredentials: [{ type: 'public-key', id: rawId }], userVerification: 'required', extensions: { prf: { eval: { first: prfSalt } } } },
  });
  return a.getClientExtensionResults()?.prf?.results?.first || null;
}

/** Unlocks with one of her saved passkeys. Returns { key, bytes } or null. */
export async function unlockWithPasskey(passkeys, meta) {
  for (const p of passkeys || []) {
    const out = await prfFor(fromB64(p.id), fromB64(p.salt));
    if (!out) continue;
    const bytes = fromB64(await decryptJson(await prfKey(out), p.wrapped));
    const key = await importAesKey(bytes);
    try {
      if ((await decryptJson(key, meta.verifier)) === VERIFY_TEXT) return { key, bytes };
    } catch {
      /* try the next one */
    }
  }
  return null;
}
