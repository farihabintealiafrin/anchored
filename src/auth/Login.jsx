import { useState } from 'react';
import { supabase } from './supabaseClient.js';
import AuthLayout from './AuthLayout.jsx';
import Button from '../components/ui/Button.jsx';
import { Field, inputClass } from '../components/ui/Field.jsx';

// Step 1 of 2: email and password. There is no sign-up here on purpose.
export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      setMessage(
        error.message?.toLowerCase().includes('invalid')
          ? "That email and password didn't match. Take a breath and try again."
          : "Couldn't sign in just now. Check your connection and try again."
      );
    }
  }

  return (
    <AuthLayout>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Email">
          {(id) => <input id={id} type="email" autoComplete="username" required className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Field label="Password">
          {(id) => (
            <input id={id} type="password" autoComplete="current-password" required className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
          )}
        </Field>
        {message && (
          <p role="alert" className="rounded-xl bg-surface-2 p-3 text-sm">
            {message}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? 'Opening…' : 'Come in'}
        </Button>
      </form>
    </AuthLayout>
  );
}
