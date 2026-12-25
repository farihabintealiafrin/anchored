import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../auth/supabaseClient.js';
import EnrollAuthenticator from '../../auth/EnrollAuthenticator.jsx';
import Button from '../../components/ui/Button.jsx';
import { toast } from '../../components/ui/toastStore.js';
import { Icon } from '../../components/ui/RoomIcon.jsx';

/** Settings → Two-step verification: see, add and remove authenticator devices. */
export default function TwoStepDevices() {
  const [factors, setFactors] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [adding, setAdding] = useState(false);
  const [asking, setAsking] = useState(null); // the device she is about to remove

  const load = useCallback(async () => {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) return; // offline: keep what was shown
    setLoaded(true);
    setFactors((data?.totp || []).filter((f) => f.status === 'verified'));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function removeFactor(f) {
    if (factors.length < 2) return;
    setAsking(null);
    const { error } = await supabase.auth.mfa.unenroll({ factorId: f.id });
    if (error) toast({ message: "Couldn't remove that device just now. Please try again." });
    else {
      toast({ message: 'Device removed.' });
      load();
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {factors.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2">
            <span className="flex items-center gap-2"><Icon name="Smartphone" className="text-muted" /> {f.friendly_name || 'Authenticator'}</span>
            {factors.length > 1 &&
              (asking === f.id ? (
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  Its codes will stop working. Keep the one you still have.
                  <Button variant="soft" onClick={() => removeFactor(f)}>
                    Yes, remove
                  </Button>
                  <Button variant="ghost" onClick={() => setAsking(null)}>
                    Keep it
                  </Button>
                </span>
              ) : (
                <Button variant="quiet" onClick={() => setAsking(f.id)}>
                  Remove
                </Button>
              ))}
          </li>
        ))}
      </ul>
      {loaded && factors.length < 2 && <p className="text-sm text-muted">Add a backup device — if you lose your phone, this is how you get back in.</p>}
      {adding ? (
        <EnrollAuthenticator
          label="Backup device"
          onDone={() => {
            setAdding(false);
            toast({ message: 'Backup device added. You can rest easier now.' });
            load();
          }}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <Button variant="soft" onClick={() => setAdding(true)}>
          Add a backup device
        </Button>
      )}
    </div>
  );
}
