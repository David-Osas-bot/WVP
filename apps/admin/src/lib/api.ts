import { createClient } from '@supabase/supabase-js';
export const sb = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
const BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');
export async function api<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const { data } = await sb.auth.getSession();
  let r: Response;
  try {
    r = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token}` },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('Could not reach the API. Check that it is running and that this origin is allowed by CORS.');
  }
  const json: any = await r.json().catch(() => ({}));
  if (r.status === 401) await sb.auth.signOut();
  if (!r.ok) throw new Error(json.error ?? `Request failed (${r.status})`);
  return json;
}
