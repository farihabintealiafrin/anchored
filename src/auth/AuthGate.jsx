import { useEffect } from 'react';
import { useAuth } from './useAuth.js';
import { supabase } from './supabaseClient.js';
import { useStore } from '../store/index.js';
import Login from './Login.jsx';
import TwoStepSetup from './TwoStepSetup.jsx';
import TwoStepVerify from './TwoStepVerify.jsx';
import AuthLayout from './AuthLayout.jsx';

/**
 * Nothing behind this gate renders, and no data loads, until both steps pass (aal2).
 */
export default function AuthGate({ children }) {
  const auth = useAuth();
  const userId = auth.step === 'ready' ? auth.session?.user?.id : null;
  const status = useStore((s) => s.status);

  useEffect(() => {
    if (userId) useStore.getState().init(userId, supabase);
    else useStore.getState().teardown();
  }, [userId]);

  switch (auth.step) {
    case 'unconfigured':
      return (
        <AuthLayout>
          <p className="text-center text-muted">
            Anchored isn't connected to its safe place yet. Once the Supabase keys are added to the site's settings, this page will
            become your sign-in.
          </p>
        </AuthLayout>
      );
    case 'loading':
      return <AuthLayout><p className="text-center text-muted">Opening gently…</p></AuthLayout>;
    case 'signedOut':
      return <Login />;
    case 'needsSetup':
      return <TwoStepSetup onDone={auth.refresh} />;
    case 'needsCode':
      return <TwoStepVerify factors={auth.factors} onDone={auth.refresh} />;
    case 'ready':
      return status === 'ready' ? children : <AuthLayout><p className="text-center text-muted">Bringing your things in…</p></AuthLayout>;
    default:
      return null;
  }
}
