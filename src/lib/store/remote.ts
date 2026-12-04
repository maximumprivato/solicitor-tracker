import type { TypedClient } from '../supabase/client';
import type { Database, Json } from '../supabase/database.types';
import { normaliseStages } from '../stages';
import { defaultProfile } from './defaults';
import { OUTCOMES, type AppRecord, type ChecklistItem, type Outcome, type Priority, type Profile } from './types';

type AppRow = Database['public']['Tables']['applications']['Row'];
type ItemRow = Database['public']['Tables']['checklist_items']['Row'];
type ProfileRow = Database['public']['Tables']['profile']['Row'];

export interface RemoteSnapshot {
  applications: Record<string, AppRecord>;
  checklist: Record<string, ChecklistItem>;
  profile: Profile | null;
}

export interface RemoteAdapter {
  fetchAll(): Promise<RemoteSnapshot>;
  upsertApps(records: AppRecord[]): Promise<void>;
  upsertItems(items: ChecklistItem[]): Promise<void>;
  deleteItems(ids: string[]): Promise<void>;
  upsertProfile(p: Profile): Promise<void>;
  deleteAll(): Promise<void>;
  subscribe(onChange: () => void): () => void;
}

const isOutcome = (s: string | null): s is Outcome => s !== null && (OUTCOMES as readonly string[]).includes(s);
const isPriority = (n: number | null): n is Priority => n === 1 || n === 2 || n === 3;

function draftsFromJson(j: Json): Record<string, string> {
  const out: Record<string, string> = {};
  if (j && typeof j === 'object' && !Array.isArray(j)) {
    for (const [k, v] of Object.entries(j)) if (typeof v === 'string') out[k] = v;
  }
  return out;
}

export function rowToApp(r: AppRow): AppRecord {
  return {
    firmId: r.firm_id,
    favourite: r.favourite,
    stages: normaliseStages(r.stages),
    outcome: isOutcome(r.outcome) ? r.outcome : null,
    notes: r.notes ?? '',
    priority: isPriority(r.priority) ? r.priority : null,
    myDeadline: r.my_deadline,
    drafts: draftsFromJson(r.drafts),
    updatedAt: r.updated_at,
  };
}

function rowToItem(r: ItemRow): ChecklistItem {
  return { id: r.id, firmId: r.firm_id, label: r.label, done: r.done, position: r.position, createdAt: r.created_at, updatedAt: r.updated_at };
}

function rowToProfile(r: ProfileRow): Profile {
  const d = defaultProfile();
  return {
    displayName: r.display_name ?? '',
    homeTown: r.home_town ?? d.homeTown,
    predictedGrades: r.predicted_grades ?? '',
    defaultView: r.default_view === 'cards' ? 'cards' : 'table',
    reminderDays: r.reminder_days ?? d.reminderDays,
    nearbyCities: r.nearby_cities ?? d.nearbyCities,
    theme: r.theme === 'light' || r.theme === 'dark' ? r.theme : 'system',
    remindersOptIn: r.reminders_opt_in,
    icsToken: r.ics_token,
    updatedAt: r.updated_at,
  };
}

function check(error: { message: string; code?: string; hint?: string | null } | null): void {
  if (error) throw new Error([error.code, error.message, error.hint].filter(Boolean).join(' · '));
}

export function createRemote(sb: TypedClient, userId: string): RemoteAdapter {
  return {
    async fetchAll() {
      const [apps, items, profile] = await Promise.all([
        sb.from('applications').select('*'),
        sb.from('checklist_items').select('*'),
        sb.from('profile').select('*').maybeSingle(),
      ]);
      check(apps.error);
      check(items.error);
      check(profile.error);
      const applications: Record<string, AppRecord> = {};
      for (const r of apps.data ?? []) applications[r.firm_id] = rowToApp(r);
      const checklist: Record<string, ChecklistItem> = {};
      for (const r of items.data ?? []) checklist[r.id] = rowToItem(r);
      return { applications, checklist, profile: profile.data ? rowToProfile(profile.data) : null };
    },

    async upsertApps(records) {
      const { error } = await sb.from('applications').upsert(
        records.map((a) => ({
          user_id: userId,
          firm_id: a.firmId,
          favourite: a.favourite,
          stages: a.stages,
          outcome: a.outcome,
          notes: a.notes,
          priority: a.priority,
          my_deadline: a.myDeadline,
          drafts: a.drafts,
          updated_at: a.updatedAt,
        })),
        { onConflict: 'user_id,firm_id' },
      );
      check(error);
    },

    async upsertItems(items) {
      const { error } = await sb.from('checklist_items').upsert(
        items.map((i) => ({ id: i.id, user_id: userId, firm_id: i.firmId, label: i.label, done: i.done, position: i.position, created_at: i.createdAt, updated_at: i.updatedAt })),
      );
      check(error);
    },

    async deleteItems(ids) {
      const { error } = await sb.from('checklist_items').delete().in('id', ids);
      check(error);
    },

    async upsertProfile(p) {
      const row: Database['public']['Tables']['profile']['Insert'] = {
        user_id: userId,
        display_name: p.displayName || null,
        home_town: p.homeTown,
        predicted_grades: p.predictedGrades || null,
        default_view: p.defaultView,
        reminder_days: p.reminderDays,
        nearby_cities: p.nearbyCities,
        theme: p.theme,
        reminders_opt_in: p.remindersOptIn,
        updated_at: p.updatedAt,
      };
      if (p.icsToken) row.ics_token = p.icsToken;
      const { error } = await sb.from('profile').upsert(row, { onConflict: 'user_id' });
      check(error);
    },

    async deleteAll() {
      const a = await sb.from('applications').delete().eq('user_id', userId);
      check(a.error);
      const b = await sb.from('checklist_items').delete().eq('user_id', userId);
      check(b.error);
    },

    subscribe(onChange) {
      const channel = sb
        .channel(`progress-${userId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'applications', filter: `user_id=eq.${userId}` }, onChange)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'checklist_items', filter: `user_id=eq.${userId}` }, onChange)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'profile', filter: `user_id=eq.${userId}` }, onChange)
        .subscribe();
      return () => {
        void sb.removeChannel(channel);
      };
    },
  };
}
