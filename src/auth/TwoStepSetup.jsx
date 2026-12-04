import AuthLayout from './AuthLayout.jsx';
import EnrollAuthenticator from './EnrollAuthenticator.jsx';
import Button from '../components/ui/Button.jsx';
import { supabase } from './supabaseClient.js';

// First sign-in: two-step verification must be set up before anything else opens.
export default function TwoStepSetup({ onDone }) {
  return (
    <AuthLayout>
      <h2 className="font-heading text-2xl">Set up two-step verification</h2>
      <p className="mb-4 mt-1 text-sm text-muted">
        One small step to keep your space yours. After your password, you'll also type a 6-digit code from your phone. Even someone
        who learns your password can't get in without it.
      </p>
      <EnrollAuthenticator label="First device" onDone={onDone} />
      <Button variant="quiet" className="mt-4" onClick={() => supabase.auth.signOut()}>
        Sign out
      </Button>
    </AuthLayout>
  );
}
