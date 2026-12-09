// Loaded by Anchored's service worker. When she taps a reminder notification,
// bring the open Anchored window forward (or open one) at the right page.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
          if ('navigate' in client) client.navigate(url).catch(() => {});
          return client.focus();
        }
      }
      return self.clients.openWindow ? self.clients.openWindow(url) : undefined;
    })
  );
});

// Closed-app reminders from the anchored-push function (Web Push). If she's looking at
// Anchored right now, it shows as a gentle note in the app instead of a notification.
self.addEventListener('push', (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch {
    d = { title: event.data ? event.data.text() : '' };
  }
  const scope = self.registration.scope;
  const url = `${scope}#${d.route || '/'}`;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const looking = list.find((c) => c.url.startsWith(scope) && c.focused && c.visibilityState === 'visible');
      if (looking) {
        looking.postMessage({ type: 'anchored-reminder', title: d.title, body: d.body, route: d.route });
        return undefined;
      }
      return self.registration.showNotification(d.title || 'Anchored', {
        body: d.body || '',
        tag: d.tag,
        icon: `${scope}pwa-192.png`,
        badge: `${scope}pwa-192.png`,
        data: { url },
      });
    })
  );
});
