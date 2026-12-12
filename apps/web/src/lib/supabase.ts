import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.SUPABASE_URL as string | undefined;
const anon = import.meta.env.SUPABASE_ANON_KEY as string | undefined;

if (!url || !anon) {
  console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY. Copy .env.example to .env.local.');
}

// Used for authentication only. All data goes through the API.
export const supabase = createClient(url ?? 'http://localhost', anon ?? 'missing');
