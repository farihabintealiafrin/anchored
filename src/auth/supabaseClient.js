// The Supabase connection. Keys come only from environment variables
// (GitHub repository secrets on the live site, .env.local on a computer).
// The publishable key is safe in the browser: the database rules (RLS) do the protecting.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isConfigured = Boolean(url && key);

export const supabase = isConfigured
  ? createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null;
