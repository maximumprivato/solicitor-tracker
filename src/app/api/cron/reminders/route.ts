import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import { supabaseOrigin } from '@/lib/supabase/url';
import { getFirm } from '@/lib/firms';
import { addDays, formatDay, isIsoDate, todayLondon } from '@/lib/dates';
import { isApplied } from '@/lib/stages';

export const dynamic = 'force-dynamic';

/**
 * Daily email reminders (opt-in), run by Vercel Cron (see vercel.json).
 * Needs SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, REMINDER_FROM_EMAIL and
 * CRON_SECRET. Server-only: the service-role key never reaches the browser.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Unauthorised', { status: 401 });

  const url = supabaseOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.REMINDER_FROM_EMAIL;
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? '';
  if (!url || !serviceKey || !resendKey || !from) return Response.json({ skipped: 'Reminders are not configured' });

  const sb = createClient<Database>(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: profiles, error } = await sb.from('profile').select('user_id, display_name, reminder_days').eq('reminders_opt_in', true);
  if (error) return Response.json({ error: 'Could not read profiles' }, { status: 500 });

  const today = todayLondon();
  let sent = 0;
  for (const p of profiles ?? []) {
    const days = p.reminder_days ?? 7;
    const { data: apps } = await sb.from('applications').select('firm_id, stages, outcome, my_deadline').eq('user_id', p.user_id).eq('favourite', true);
    const lines: string[] = [];
    for (const a of apps ?? []) {
      const firm = getFirm(a.firm_id);
      if (!firm || a.outcome || isApplied(a.stages)) continue;
      if (isIsoDate(firm.deadline) && (firm.deadline === addDays(today, days) || firm.deadline === addDays(today, 1))) {
        lines.push(`${firm.name} closes ${formatDay(firm.deadline, { weekday: true })}`);
      }
      if (isIsoDate(a.my_deadline) && a.my_deadline === addDays(today, 1)) lines.push(`Your target for ${firm.name} is tomorrow`);
    }
    if (lines.length === 0) continue;

    const { data: user } = await sb.auth.admin.getUserById(p.user_id);
    const to = user.user?.email;
    if (!to) continue;
    const text = `Hi${p.display_name ? ` ${p.display_name}` : ''},\n\n${lines.map((l) => `• ${l}`).join('\n')}\n\nOpen your tracker: ${site || 'your tracker'}\n\nTurn these emails off in Settings → Reminders.`;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject: lines.length === 1 ? lines[0] : `${lines.length} apprenticeship deadlines coming up`, text }),
    });
    if (res.ok) sent++;
  }
  return Response.json({ checked: profiles?.length ?? 0, sent });
}
