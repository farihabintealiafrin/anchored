// Closed-app reminders through Web Push. Only used once she has set up the
// anchored-push function (supabase/push.sql + supabase/functions/anchored-push) and
// tapped "Turn on" on a device. The app writes the next two weeks of reminder times;
// the server timer sends each one when it's due, even with Anchored closed.
import { supabase } from '../auth/supabaseClient.js';

export function pushSupported() {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function keyBytes(base64url) {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function registration() {
  if (!pushSupported()) return null;
  return (await navigator.serviceWorker.getRegistration()) || null;
}

/** This device's push subscription, or null. */
export async function currentSubscription() {
  try {
    const reg = await registration();
    return (await reg?.pushManager?.getSubscription()) || null;
  } catch {
    return null;
  }
}

/** The public half of the push key, once the server is set up (else null). */
export async function serverKey() {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('anchored_push_key');
  if (error) return null;
  return data || null;
}

/**
 * Turns push on for this device. Returns 'on', 'not-set-up', 'denied', 'unsupported' or 'error'.
 */
export async function enablePush(userId) {
  if (!pushSupported() || !supabase) return 'unsupported';
  const key = await serverKey();
  if (!key) return 'not-set-up';
  const perm = await Notification.requestPermission().catch(() => Notification.permission);
  if (perm !== 'granted') return 'denied';
  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) });
    const json = sub.toJSON();
    const device = /Android/i.test(navigator.userAgent) ? 'Android' : /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone or iPad' : /Windows/i.test(navigator.userAgent) ? 'Windows' : /Mac/i.test(navigator.userAgent) ? 'Mac' : 'This device';
    const { error } = await supabase
      .from('push_subscription')
      .upsert({ user_id: userId, endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth, device }, { onConflict: 'endpoint' });
    if (error) return 'error';
    return 'on';
  } catch {
    return 'error';
  }
}

/** Turns push off for this device only. */
export async function disablePush() {
  const sub = await currentSubscription();
  if (!sub) return;
  if (supabase) await supabase.from('push_subscription').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe().catch(() => {});
}

/**
 * Replaces the upcoming push times with `rows` (from pushScheduleRows).
 * Times already sent stay sent, so nothing rings twice.
 */
export async function syncPushSchedule(userId, rows, now = new Date()) {
  if (!supabase || !userId) return false;
  const del = await supabase.from('push_schedule').delete().is('sent_at', null).gt('fire_at', now.toISOString());
  if (del.error) return false;
  if (!rows.length) return true;
  const { error } = await supabase
    .from('push_schedule')
    .upsert(rows.map((r) => ({ ...r, user_id: userId })), { onConflict: 'user_id,key', ignoreDuplicates: true });
  return !error;
}

/** A test push in about a minute, so she can see it arrive with the app closed. */
export async function sendTestPush(userId) {
  if (!supabase || !userId) return false;
  const at = new Date(Date.now() + 30 * 1000);
  const { error } = await supabase
    .from('push_schedule')
    .insert({ user_id: userId, key: `test:${at.getTime()}`, fire_at: at.toISOString(), title: 'Anchored', body: 'Push reminders are working. This one came with the app closed.', route: '/settings' });
  return !error;
}
