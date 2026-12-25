import { useEffect } from 'react';
import { useAuth } from './useAuth.js';
import { supabase } from './supabaseClient.js';
import { useStore } from '../store/index.js';
import Login from './Login.jsx';
import TwoStepSetup from './TwoStepSetup.jsx';
import TwoStepVerify from './TwoStepVerify.jsx';
import AuthLayout from './AuthLayout.jsx';
import Button from '../components/ui/Button.jsx';

function TryAgain({ children, onRetry }) {
  return (
    <AuthLayout>
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="text-muted">{children}</p>
        <Button onClick={onRetry}>Try again</Button>
      </div>
    </AuthLayout>
  );
}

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
    case 'offline':
      return <TryAgain onRetry={auth.refresh}>Anchored can't reach the internet to check it's you. Everything you wrote is safe. It will open by itself when you're back online.</TryAgain>;
    case 'signedOut':
      return <Login />;
    case 'needsSetup':
      return <TwoStepSetup onDone={auth.refresh} />;
    case 'needsCode':
      return <TwoStepVerify factors={auth.factors} onDone={auth.refresh} />;
    case 'ready':
      if (status === 'ready') return children;
      if (status === 'needsCloud') {
        return <TryAgain onRetry={() => useStore.getState().init(userId, supabase)}>This is a new device, so your things need to come in from your account first. The connection didn't hold just now.</TryAgain>;
      }
      if (status === 'deviceError') {
        return (
          <TryAgain onRetry={() => window.location.reload()}>
            This browser wouldn't open its storage. Private browsing or a full device can cause that. Your things are still safe in your account.
          </TryAgain>
        );
      }
      return <AuthLayout><p className="text-center text-muted">Bringing your things in…</p></AuthLayout>;
    default:
      return null;
  }
}
