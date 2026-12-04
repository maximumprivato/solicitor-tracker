import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import { supabaseOrigin } from '@/lib/supabase/url';
import { FIRMS } from '@/lib/firms';
import { buildIcs, firmEvents } from '@/lib/ics';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Per-user calendar feed. The secret token in the URL is the only credential:
 * the database function `ics_feed` returns just that user's favourites.
 * Uses the public anon key, never the service-role key.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const token = (await params).token.replace(/\.ics$/i, '');
  const url = supabaseOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anon || !UUID.test(token)) return new Response('Not found', { status: 404 });

  const sb = createClient<Database>(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.rpc('ics_feed', { feed_token: token });
  if (error) return new Response('Calendar unavailable', { status: 502 });
  if (!data || data.length === 0) {
    // Unknown token and "no favourites yet" look the same, so tokens can't be probed.
    return new Response(buildIcs([], 'My apprenticeship deadlines'), { headers: icsHeaders() });
  }

  const ids = new Set(data.map((r) => r.firm_id));
  const targets = Object.fromEntries(data.map((r) => [r.firm_id, r.my_deadline]));
  const firms = FIRMS.filter((f) => ids.has(f.id));
  return new Response(buildIcs(firmEvents(firms, targets), 'My apprenticeship deadlines'), { headers: icsHeaders() });
}

function icsHeaders(): HeadersInit {
  return {
    'Content-Type': 'text/calendar; charset=utf-8',
    'Content-Disposition': 'inline; filename="apprenticeship-deadlines.ics"',
    'Cache-Control': 'private, max-age=900',
    'X-Robots-Tag': 'noindex',
  };
}
