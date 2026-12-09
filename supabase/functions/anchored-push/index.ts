// Anchored · anchored-push (a Supabase Edge Function)
// Every minute, the timer from supabase/push.sql calls this. It sends the reminders that
// are due to every device that agreed to notifications.
//
// Paste this whole file into Supabase → Edge Functions → Deploy a new function → Via Editor,
// name it exactly  anchored-push , and turn OFF "Verify JWT" for it.
//
// It uses only the public (publishable) key, like the app. It cannot read any table: it can
// only call the three anchored_push_* database functions, and each of them first checks the
// timer's random password (made by push.sql). No secret Supabase key is used.
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as webpush from 'jsr:@negrel/webpush@0.5.0';

function publishableKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}');
    if (keys.default) return keys.default;
  } catch {
    /* fall back below */
  }
  return Deno.env.get('SUPABASE_ANON_KEY') || '';
}

const db = createClient(Deno.env.get('SUPABASE_URL')!, publishableKey(), { auth: { persistSession: false, autoRefreshToken: false } });

// Who the push services may contact about problems. A placeholder; nothing is sent here.
const CONTACT = 'mailto:anchored-reminders@users.noreply.github.com';
const TTL_SECONDS = 15 * 60; // a reminder more than 15 minutes late isn't worth showing

type Due = { user_id: string; key: string; title: string; body: string | null; route: string | null };
type Sub = { id: string; user_id: string; endpoint: string; p256dh: string; auth: string };

Deno.serve(async (req) => {
  const secret = req.headers.get('x-anchored-cron') || '';
  if (secret.length < 32) return new Response('Not for you', { status: 401 });
  try {
    const { data, error } = await db.rpc('anchored_push_take_due', { p_secret: secret });
    if (error) throw error;
    if (!data) return new Response('Not for you', { status: 401 });

    // First run: make the push keys once and keep them on the server.
    let vapid = data.vapid;
    if (!vapid?.privateKey) {
      const keys = await webpush.generateVapidKeys({ extractable: true });
      vapid = { ...(await webpush.exportVapidKeys(keys)), applicationServerKey: await webpush.exportApplicationServerKey(keys) };
      const saved = await db.rpc('anchored_push_save_keys', { p_secret: secret, p_vapid: vapid });
      if (saved.error) throw saved.error;
    }

    const due: Due[] = data.due || [];
    const subs: Sub[] = data.subs || [];
    if (!due.length || !subs.length) return Response.json({ due: due.length, sent: 0 });

    const vapidKeys = await webpush.importVapidKeys({ publicKey: vapid.publicKey, privateKey: vapid.privateKey }, { extractable: false });
    const server = await webpush.ApplicationServer.new({ contactInformation: CONTACT, vapidKeys });

    let sent = 0;
    const gone = new Set<string>();
    for (const r of due) {
      const payload = JSON.stringify({ title: r.title, body: r.body || '', tag: r.key, route: r.route || '/' });
      for (const s of subs.filter((x) => x.user_id === r.user_id && !gone.has(x.id))) {
        try {
          await server.subscribe({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }).pushTextMessage(payload, { ttl: TTL_SECONDS, urgency: webpush.Urgency.High });
          sent++;
        } catch (e) {
          // The device unsubscribed or its browser was reset: forget that device.
          if (e instanceof webpush.PushMessageError && e.isGone()) gone.add(s.id);
        }
      }
    }
    if (gone.size) await db.rpc('anchored_push_forget', { p_secret: secret, p_ids: [...gone] });
    return Response.json({ due: due.length, sent, forgotten: gone.size });
  } catch (e) {
    return new Response(`Something went wrong: ${e instanceof Error ? e.message : String(e)}`, { status: 500 });
  }
});
