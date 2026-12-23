// Server-only Supabase client. Uses SUPABASE_SERVICE_ROLE_KEY, which never
// reaches the browser; the database then refuses the public anon key
// (see supabase_setup.sql). Until the service key is set, it falls back to the
// anon key so an existing deployment keeps working, and logs a warning.
import { createClient } from '@supabase/supabase-js';

let client;
let warned = false;

export function serverDb() {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !(service || anon)) {
    client = null;
    return client;
  }
  if (!service && !warned) {
    warned = true;
    console.warn('SUPABASE_SERVICE_ROLE_KEY is not set: falling back to the public anon key. Set it and re-run supabase_setup.sql to lock the database.');
  }
  client = createClient(url, service || anon, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
