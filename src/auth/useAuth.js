// Works out where she is in the sign-in journey:
// signedOut → (password) → needsSetup / needsCode → (6-digit code) → ready (aal2).
// 'offline' means a sign-in is remembered here but couldn't be checked just now.
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, isConfigured } from './supabaseClient.js';

/** Works out the step for a session. Returns null when it can't be checked right now. */
export async function stepFor(auth, session) {
  if (!session) return { step: 'signedOut', session: null, factors: [] };
  const { data: aal, error } = await auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) return null;
  if (aal.currentLevel === 'aal2') return { step: 'ready', session, factors: [] };
  const { data: f, error: listError } = await auth.mfa.listFactors();
  // A dropped connection must never look like "no authenticator yet".
  if (listError || !f) return null;
  const verified = (f.totp || []).filter((x) => x.status === 'verified');
  return { step: verified.length ? 'needsCode' : 'needsSetup', session, factors: verified };
}

export function useAuth() {
  const [state, setState] = useState({ step: isConfigured ? 'loading' : 'unconfigured', session: null, factors: [] });
  const latest = useRef(0);

  const evaluate = useCallback(async (session, uncertain = false) => {
    const turn = ++latest.current;
    const next = uncertain ? null : await stepFor(supabase.auth, session).catch(() => null);
    if (turn !== latest.current) return; // something newer happened, such as signing out
    // A wobbly connection never closes a space that is already open.
    setState((cur) => next || (cur.step === 'ready' ? cur : { step: 'offline', session: null, factors: [] }));
  }, []);

  const refresh = useCallback(async () => {
    const { data, error } = await supabase.auth.getSession().catch((e) => ({ data: null, error: e }));
    // An expired sign-in that couldn't be renewed for lack of a connection is not a sign-out.
    const uncertain = !data?.session && error?.name === 'AuthRetryableFetchError';
    await evaluate(data?.session || null, uncertain);
  }, [evaluate]);

  useEffect(() => {
    if (!isConfigured) return undefined;
    let alive = true;
    refresh();
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return; // refresh() above reads it, and knows offline from signed out
      // Defer so we never call Supabase inside its own callback.
      setTimeout(() => alive && evaluate(session), 0);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [evaluate, refresh]);

  // Back online: check again without her having to do anything.
  useEffect(() => {
    if (state.step !== 'offline') return undefined;
    window.addEventListener('online', refresh);
    return () => window.removeEventListener('online', refresh);
  }, [state.step, refresh]);

  return { ...state, refresh };
}
