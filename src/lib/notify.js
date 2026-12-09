// System notifications on this device. Asked for only when she taps the button,
// and shown through the service worker so a tap brings Anchored back to the front.

export function notifySupported() {
  return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;
}

/** 'granted' | 'denied' | 'default' | 'unsupported' */
export function notifyPermission() {
  return notifySupported() ? Notification.permission : 'unsupported';
}

export async function askToNotify() {
  if (!notifySupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/** Shows one notification. Returns true when the device showed it. */
export async function showNotification({ title, body = '', tag, route = '/' }) {
  if (notifyPermission() !== 'granted') return false;
  const base = import.meta.env.BASE_URL || '/';
  const url = `${base}#${route}`;
  const options = { body, tag, icon: `${base}pwa-192.png`, badge: `${base}pwa-192.png`, data: { url } };
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    if (reg?.showNotification) {
      await reg.showNotification(title, options);
      return true;
    }
    new Notification(title, options); // e.g. while developing, with no service worker
    return true;
  } catch {
    return false;
  }
}
