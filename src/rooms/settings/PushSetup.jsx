import { useEffect, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useStore } from '../../store/index.js';
import { toast } from '../../components/ui/toastStore.js';
import { pushSupported, currentSubscription, serverKey, enablePush, disablePush, sendTestPush, syncPushSchedule } from '../../lib/push.js';
import { pushScheduleRows } from '../../store/selectors/reminders.js';
import { settingsFrom } from '../../store/selectors/core.js';

const PLACEHOLDER = 'https://YOUR-PROJECT.supabase.co';

/** Her project's address, for the setup SQL (the public URL the app already uses). */
export function projectOrigin(url = import.meta.env.VITE_SUPABASE_URL) {
  try {
    return new URL(url).origin;
  } catch {
    return PLACEHOLDER;
  }
}

export function fillSetupSql(sql, origin = projectOrigin()) {
  return sql.split(PLACEHOLDER).join(origin);
}

async function loadText(which) {
  if (which === 'sql') return fillSetupSql((await import('../../../supabase/push.sql?raw')).default);
  return (await import('../../../supabase/functions/anchored-push/index.ts?raw')).default;
}

function CopyBlock({ which, label }) {
  const [text, setText] = useState('');
  async function copy() {
    const t = text || (await loadText(which));
    setText(t);
    try {
      await navigator.clipboard.writeText(t);
      toast({ message: `${label} copied. Paste it in Supabase.` });
    } catch {
      toast({ message: 'Copying was blocked here, so the text is shown below. Select it all and copy.' });
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button variant="soft" onClick={copy}>
          <Icon name="ClipboardList" size={16} /> Copy the {label === 'Setup SQL' ? 'setup SQL' : 'function code'}
        </Button>
        {!text && (
          <Button variant="quiet" onClick={async () => setText(await loadText(which))}>
            Show it
          </Button>
        )}
      </div>
      {text && <textarea readOnly value={text} aria-label={label} className="h-40 w-full rounded-xl border border-line bg-surface p-2 font-mono text-xs text-ink" onFocus={(e) => e.target.select()} />}
    </div>
  );
}

/** Closed-app reminders: setup steps (once) and the switch for this device. */
export default function PushSetup({ s, save }) {
  const [state, setState] = useState({ checked: false, ready: false, here: false });
  const [busy, setBusy] = useState(false);

  async function check() {
    const [key, sub] = await Promise.all([serverKey(), currentSubscription()]);
    setState({ checked: true, ready: !!key, here: !!sub });
  }
  useEffect(() => {
    check();
  }, []);

  if (!pushSupported()) {
    return <p className="text-sm text-muted">This browser can't receive push reminders. On an iPhone, add Anchored to the Home Screen first, then open it from there.</p>;
  }

  async function turnOn() {
    setBusy(true);
    const { userId, collections } = useStore.getState();
    const result = await enablePush(userId);
    setBusy(false);
    if (result === 'on') {
      save({ push: true, notify: true });
      const settings = settingsFrom(collections.settings);
      await syncPushSchedule(userId, pushScheduleRows(collections, { ...settings, reminders: { ...settings.reminders, push: true } }));
      toast({ message: 'Push reminders are on for this device. Try “Send a test”, then close Anchored.' });
    } else if (result === 'not-set-up') toast({ message: 'The server part isn’t ready yet. Do the three steps above, wait a minute, then try again.' });
    else if (result === 'denied') toast({ message: 'This device said no to notifications. You can allow them in the browser’s site settings.' });
    else toast({ message: 'That didn’t work this time. Check you’re online and try again in a moment.' });
    check();
  }

  async function turnOff() {
    await disablePush();
    check();
    toast({ message: 'Push reminders are off for this device. Reminders still ring while Anchored is open.' });
  }

  async function test() {
    const ok = await sendTestPush(useStore.getState().userId);
    toast({ message: ok ? 'A test is on its way within a minute or two. Close Anchored now to see it arrive.' : 'The test couldn’t be sent. Check you’re online.' });
  }

  return (
    <div className="flex flex-col gap-3">
      {state.here ? (
        <p className="rounded-2xl bg-surface-2 p-3">Push reminders are on for this device. They arrive even when Anchored is closed, usually within a minute of their time.</p>
      ) : (
        <p className="text-sm">
          With push on, your reminders and prayer notes arrive on this device even when Anchored is closed. It needs a small piece set up in Supabase once (about 15 minutes),
          then one tap on each device.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {state.here ? (
          <>
            <Button variant="soft" onClick={test}>
              <Icon name="BellRing" size={16} /> Send a test
            </Button>
            <Button variant="quiet" onClick={turnOff}>
              Turn off on this device
            </Button>
          </>
        ) : (
          <Button onClick={turnOn} disabled={busy || (state.checked && !state.ready)}>
            <Icon name="Bell" size={16} /> Turn on push on this device
          </Button>
        )}
        {state.checked && !state.ready && (
          <Button variant="quiet" onClick={check}>
            I've done the steps, check again
          </Button>
        )}
      </div>
      {s.push && !state.here && state.ready && <p className="text-xs text-muted">Push is on for another of your devices. Tap the button to add this one too.</p>}

      <details className="rounded-2xl bg-surface-2 p-4" open={state.checked && !state.ready ? true : undefined}>
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">{state.ready ? 'Setup is done (the steps, in case you need them again)' : 'Set up push (once)'}</summary>
        <ol className="mt-3 flex list-decimal flex-col gap-4 pl-5 text-sm">
          <li>
            <p className="mb-2">
              Open your project at supabase.com. In the left bar, choose <b>SQL Editor</b>, then <b>New query</b>. Paste this in, then tap <b>Run</b>. It should say “Success”.
            </p>
            <CopyBlock which="sql" label="Setup SQL" />
          </li>
          <li>
            <p className="mb-2">
              In the left bar, choose <b>Edge Functions</b> → <b>Deploy a new function</b> → <b>Via Editor</b>. Name it exactly <b>anchored-push</b>. Delete the sample code, paste
              this in its place, then tap <b>Deploy function</b>.
            </p>
            <CopyBlock which="function" label="Function code" />
          </li>
          <li>
            Still on that function, open its <b>Details</b> (or settings) and turn <b>off</b> “Verify JWT” / “Enforce JWT verification”, then <b>Save</b>. This is safe: the
            function checks its own random password, which only your timer knows.
          </li>
          <li>Wait a minute (the timer makes the push keys on its first run), come back here and tap “Turn on push on this device”. Do the same on your phone and computer.</li>
        </ol>
        <p className="mt-3 text-xs text-muted">
          What leaves your account: only the reminder's title and note, encrypted for your device, through your browser's push service (Google for Chrome, Apple for Safari).
          No secret Supabase key is used or needed.
        </p>
      </details>
    </div>
  );
}
