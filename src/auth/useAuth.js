// Works out where she is in the sign-in journey:
// signedOut → (password) → needsSetup / needsCode → (6-digit code) → ready (aal2).
import { useCallback, useEffect, useState } from 'react';
import { supabase, isConfigured } from './supabaseClient.js';

export function useAuth() {
  const [state, setState] = useState({ step: isConfigured ? 'loading' : 'unconfigured', session: null, factors: [] });

  const evaluate = useCallback(async (session) => {
    if (!session) return setState({ step: 'signedOut', session: null, factors: [] });
    const { data: aal, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) return setState({ step: 'signedOut', session: null, factors: [] });
    if (aal.currentLevel === 'aal2') return setState({ step: 'ready', session, factors: [] });
    const { data: f } = await supabase.auth.mfa.listFactors();
    const verified = (f?.totp || []).filter((x) => x.status === 'verified');
    setState({ step: verified.length ? 'needsCode' : 'needsSetup', session, factors: verified });
  }, []);

  useEffect(() => {
    if (!isConfigured) return;
    let alive = true;
    supabase.auth.getSession().then(({ data }) => alive && evaluate(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer so we never call Supabase inside its own callback.
      setTimeout(() => alive && evaluate(session), 0);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [evaluate]);

  return { ...state, refresh: () => supabase.auth.getSession().then(({ data }) => evaluate(data.session)) };
}
