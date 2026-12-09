import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store/index.js';
import { settingsFrom } from '../../store/selectors/core.js';
import { dueReminders } from '../../store/selectors/reminders.js';
import { showNotification } from '../../lib/notify.js';
import { toast } from '../ui/toastStore.js';

const KEY = 'anchored.reminders.rung';
const CHECK_MS = 30 * 1000;

// Which reminders already rang on this device (kept two days, then forgotten).
export function loadRung(now = Date.now()) {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return Object.fromEntries(Object.entries(raw).filter(([, t]) => now - t < 2 * 86400000));
  } catch {
    return {};
  }
}

function saveRung(map) {
  try {
    localStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    /* private mode: they may ring twice, which is fine */
  }
}

/**
 * Rings her reminders while Anchored is open (in a tab or as the installed app, even in the
 * background). In the app she sees a gentle toast; when Anchored isn't the window she's
 * looking at, and she allowed notifications on this device, the device shows one instead.
 */
export default function ReminderEngine() {
  const navigate = useNavigate();
  const nav = useRef(navigate);
  nav.current = navigate;

  useEffect(() => {
    function check() {
      const { collections } = useStore.getState();
      const settings = settingsFrom(collections.settings);
      const now = new Date();
      const rung = loadRung(now.getTime());
      const due = dueReminders(collections, settings, now, new Set(Object.keys(rung)));
      if (!due.length) return;
      const looking = document.visibilityState === 'visible' && document.hasFocus();
      for (const r of due) {
        rung[r.key] = now.getTime();
        if (!looking && settings.reminders?.notify) {
          showNotification({ title: r.title, body: r.body, tag: r.key, route: r.route }).then((shown) => {
            if (!shown) toast({ message: [r.title, r.body].filter(Boolean).join(' · '), duration: 60000, action: { label: 'Open', run: () => nav.current(r.route) } });
          });
        } else {
          toast({ message: [r.title, r.body].filter(Boolean).join(' · '), duration: 60000, action: { label: 'Open', run: () => nav.current(r.route) } });
        }
      }
      saveRung(rung);
    }
    check();
    const id = setInterval(check, CHECK_MS);
    const onVis = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return null;
}
