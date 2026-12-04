import { useState } from 'react';
import { supabase } from './supabaseClient.js';
import AuthLayout from './AuthLayout.jsx';
import Button from '../components/ui/Button.jsx';
import { Field, inputClass } from '../components/ui/Field.jsx';

// Step 2 of 2: the 6-digit code from her authenticator app.
export default function TwoStepVerify({ factors, onDone }) {
  const [factorId, setFactorId] = useState(factors[0]?.id);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    setBusy(false);
    if (error) setMessage("That code didn't work. Codes change every 30 seconds, so try the newest one.");
    else onDone?.();
  }

  return (
    <AuthLayout>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <h2 className="font-heading text-2xl">One more step</h2>
          <p className="text-sm text-muted">Open your authenticator app and type the 6-digit code for Anchored.</p>
        </div>
        {factors.length > 1 && (
          <Field label="Which device?">
            {(id) => (
              <select id={id} className={inputClass} value={factorId} onChange={(e) => setFactorId(e.target.value)}>
                {factors.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.friendly_name || 'Authenticator'}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
        <Field label="6-digit code">
          {(id) => (
            <input
              id={id}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoFocus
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
        <Button type="submit" disabled={busy || code.length !== 6}>
          {busy ? 'Checking…' : 'Open Anchored'}
        </Button>
        <Button variant="quiet" onClick={() => supabase.auth.signOut()}>
          Use a different account
        </Button>
      </form>
    </AuthLayout>
  );
}
