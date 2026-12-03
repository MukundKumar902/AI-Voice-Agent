import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, capabilities } from '../config/env.js';

let supabaseAdmin: SupabaseClient | null = null;

if (capabilities.supabase) {
  supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export { supabaseAdmin };
