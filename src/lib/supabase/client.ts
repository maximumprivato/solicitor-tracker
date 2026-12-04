import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { supabaseOrigin } from './url';

export type TypedClient = SupabaseClient<Database>;

const url = supabaseOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL);
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

/** Without these env vars the app runs in guest mode only. */
export const supabaseConfigured = Boolean(url && anonKey);

let clientPromise: Promise<TypedClient> | null = null;

/**
 * Browser client, loaded lazily so guest visitors don't download supabase-js
 * up front. Only the public anon key is used here; access is enforced by RLS.
 */
export function getSupabase(): Promise<TypedClient | null> {
  if (!supabaseConfigured || typeof window === 'undefined') return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient<Database>(url as string, anonKey as string, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          // Implicit flow so a magic link works even when opened in a different
          // browser (e.g. a phone's mail app) from the one that requested it.
          flowType: 'implicit',
        },
      }),
    );
  }
  return clientPromise;
}
