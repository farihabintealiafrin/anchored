import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient.js';
import { codeMessage } from './codeMessage.js';
import Button from '../components/ui/Button.jsx';
import { Field, inputClass } from '../components/ui/Field.jsx';

/**
 * Adds an authenticator app: shows a QR code and the manual secret, then checks one code.
 * Used for the first device (required) and for a backup device (from Settings).
 */
export default function EnrollAuthenticator({ label = 'My phone', onDone, onCancel }) {
  const [factor, setFactor] = useState(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      // Clear any half-finished setups from before, so names never clash.
      const { data: list } = await supabase.auth.mfa.listFactors();
      for (const f of list?.all || []) {
        if (f.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        issuer: 'Anchored',
        friendlyName: `${label} · ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`,
      });
      if (!alive) return;
      if (error) setMessage("Couldn't start the setup just now. Please refresh and try again.");
      else setFactor(data);
    })();
    return () => {
      alive = false;
    };
  }, [label]);

  async function verify(e) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.trim() });
    setBusy(false);
    if (error) setMessage(codeMessage(error));
    else onDone?.();
  }

  if (!factor) return <p className="text-muted">{message || 'Preparing your QR code…'}</p>;

  return (
    <form onSubmit={verify} className="flex flex-col gap-4">
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>Open your authenticator app (Google Authenticator, Microsoft Authenticator or 2FAS).</li>
        <li>Tap “+” or “Add”, then scan this code.</li>
        <li>Type the 6-digit number it shows.</li>
      </ol>
      <div className="mx-auto rounded-xl bg-white p-3">
        <img src={factor.totp.qr_code} alt="QR code for your authenticator app" width="200" height="200" />
      </div>
      <details className="text-sm">
        <summary className="min-h-11 cursor-pointer py-2 text-muted">Can't scan? Type this key instead</summary>
        <code className="mt-2 block break-all rounded-lg bg-surface-2 p-2 text-ink">{factor.totp.secret}</code>
      </details>
      <Field label="6-digit code">
        {(id) => (
          <input
            id={id}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            className={`${inputClass} text-center text-2xl tracking-[0.5em]`}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
        )}
      </Field>
      {message && (
        <p role="alert" className="rounded-xl bg-surface-2 p-3 text-sm">
          {message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy || code.length !== 6}>
          {busy ? 'Checking…' : 'Confirm'}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Not now
          </Button>
        )}
      </div>
    </form>
  );
}
