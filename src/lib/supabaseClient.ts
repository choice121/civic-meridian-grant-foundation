import { createClient } from '@supabase/supabase-js';

export const CMGF_SCHEMA = 'cmgf' as const;
export const CMGF_STORAGE_BUCKET = 'cmgf-documents' as const;

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
      db: {
        schema: CMGF_SCHEMA,
      },
    })
  : null;

/**
 * Schema-isolated query helper.
 * ALWAYS use `cmgfDb().from('...')` so queries stay strictly inside the `cmgf` schema
 * and never collide with `public` (Invitation Homes) or `mba` (Media Bulk Archiver).
 */
export function cmgfDb() {
  if (!supabase) throw new Error('Supabase client is not configured.');
  return supabase.schema(CMGF_SCHEMA);
}
