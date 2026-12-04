/* Hand-written to match supabase/schema.sql (same shape `supabase gen types` produces). */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      applications: {
        Row: {
          user_id: string;
          firm_id: string;
          favourite: boolean;
          stages: boolean[];
          outcome: string | null;
          notes: string;
          priority: number | null;
          my_deadline: string | null;
          drafts: Json;
          updated_at: string;
        };
        Insert: {
          user_id?: string;
          firm_id: string;
          favourite?: boolean;
          stages?: boolean[];
          outcome?: string | null;
          notes?: string;
          priority?: number | null;
          my_deadline?: string | null;
          drafts?: Json;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['applications']['Insert']>;
        Relationships: [];
      };
      checklist_items: {
        Row: {
          id: string;
          user_id: string;
          firm_id: string;
          label: string;
          done: boolean;
          position: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          firm_id: string;
          label: string;
          done?: boolean;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['checklist_items']['Insert']>;
        Relationships: [];
      };
      profile: {
        Row: {
          user_id: string;
          display_name: string | null;
          home_town: string | null;
          predicted_grades: string | null;
          default_view: string | null;
          reminder_days: number | null;
          nearby_cities: string[] | null;
          theme: string | null;
          reminders_opt_in: boolean;
          ics_token: string;
          updated_at: string;
        };
        Insert: {
          user_id?: string;
          display_name?: string | null;
          home_town?: string | null;
          predicted_grades?: string | null;
          default_view?: string | null;
          reminder_days?: number | null;
          nearby_cities?: string[] | null;
          theme?: string | null;
          reminders_opt_in?: boolean;
          ics_token?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['profile']['Insert']>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      ics_feed: {
        Args: { feed_token: string };
        Returns: { firm_id: string; my_deadline: string | null }[];
      };
      delete_my_account: {
        Args: Record<string, never>;
        Returns: undefined;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}
