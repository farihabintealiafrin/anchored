import Button from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useInstall, promptInstall } from '../../lib/install.js';
import { toast } from '../../components/ui/toastStore.js';

/** Install Anchored as its own app on a computer or phone, with plain steps for each. */
export default function InstallApp() {
  const { canPrompt, standalone, installedNow } = useInstall();

  async function install() {
    const outcome = await promptInstall();
    if (outcome === 'accepted') toast({ message: 'Anchored is installed. You can open it from the Start menu or the taskbar now.' });
  }

  return (
    <div className="flex flex-col gap-3">
      {standalone ? (
        <p className="rounded-2xl bg-surface-2 p-3">You're using Anchored as its own app on this device. Nothing more to do.</p>
      ) : installedNow ? (
        <p className="rounded-2xl bg-surface-2 p-3">Installed. Open Anchored from the Start menu, the desktop, or your app drawer.</p>
      ) : canPrompt ? (
        <Button className="self-start" onClick={install}>
          <Icon name="MonitorDown" size={18} /> Install Anchored on this device
        </Button>
      ) : (
        <p className="text-sm text-muted">If no Install button shows here, the steps below work the same way.</p>
      )}

      <details className="rounded-2xl bg-surface-2 p-4">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">Windows or Mac, in Chrome or Edge</summary>
        <ol className="mt-2 list-decimal pl-5 text-sm">
          <li>Open Anchored in Chrome, signed in to the Chrome profile you want it in.</li>
          <li>In the address bar, on the right, tap the small install icon (a screen with a down arrow). Or open the ⋮ menu → “Cast, save and share” → “Install page as app…”.</li>
          <li>Tap Install. Anchored opens in its own window, with no tabs or address bar.</li>
          <li>To keep it in the taskbar (Windows): right-click the Anchored icon in the taskbar → “Pin to taskbar”. On a Mac: right-click it in the Dock → Options → “Keep in Dock”.</li>
          <li>To open it when the computer starts (optional): in Chrome go to chrome://apps, right-click Anchored → “Start app when you sign in”.</li>
        </ol>
        <p className="mt-2 text-xs text-muted">In Edge it's the ⋯ menu → Apps → “Install this site as an app”. Updates arrive on their own; there's nothing to download again.</p>
      </details>

      <details className="rounded-2xl bg-surface-2 p-4">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">Android phone</summary>
        <p className="mt-2 text-sm">In Chrome, tap ⋮ → “Add to home screen” → Install. Anchored gets its own icon and opens without the browser bar.</p>
      </details>

      <details className="rounded-2xl bg-surface-2 p-4">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">iPhone or iPad</summary>
        <p className="mt-2 text-sm">In Safari, tap the Share button → “Add to Home Screen” → Add.</p>
      </details>

      <p className="text-xs text-muted">
        The installed app is the same Anchored: same sign-in, same data, same privacy. Each Chrome profile keeps its own copy on the device, so install it from the profile you use
        most.
      </p>
    </div>
  );
}
