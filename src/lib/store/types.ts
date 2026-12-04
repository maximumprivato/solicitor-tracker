export const OUTCOMES = ['Offer accepted', 'Offer declined', 'Rejected', 'Withdrawn'] as const;
export type Outcome = (typeof OUTCOMES)[number];
export type Priority = 1 | 2 | 3;
export type Theme = 'system' | 'light' | 'dark';
export type DefaultView = 'table' | 'cards';

export interface AppRecord {
  firmId: string;
  favourite: boolean;
  stages: boolean[];
  outcome: Outcome | null;
  notes: string;
  priority: Priority | null;
  myDeadline: string | null;
  /** Draft answers keyed by question index ("q0", "q1"…) */
  drafts: Record<string, string>;
  updatedAt: string;
}

export interface ChecklistItem {
  id: string;
  firmId: string;
  label: string;
  done: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface Profile {
  displayName: string;
  homeTown: string;
  predictedGrades: string;
  defaultView: DefaultView;
  reminderDays: number;
  nearbyCities: string[];
  theme: Theme;
  remindersOptIn: boolean;
  icsToken: string | null;
  updatedAt: string;
}

export interface Snapshot {
  applications: Record<string, AppRecord>;
  checklist: Record<string, ChecklistItem>;
  profile: Profile;
}

/** idle: nothing yet · local: guest, saved on this device · saving · saved · offline · error */
export type SaveStatus = 'idle' | 'local' | 'saving' | 'saved' | 'offline' | 'error';

export interface StoreState extends Snapshot {
  hydrated: boolean;
  mode: 'guest' | 'account';
  userId: string | null;
  email: string | null;
  saveStatus: SaveStatus;
  lastSavedAt: string | null;
  /** Last error from the server, shown in Settings to help fix sync problems */
  syncError: string | null;
  /** Guest data waiting for the user to decide whether to import it after sign-in */
  pendingImport: Snapshot | null;
}

export interface QueueState {
  apps: string[];
  items: string[];
  deletedItems: string[];
  profile: boolean;
  resetAll: boolean;
}

export interface ExportFile {
  app: 'solicitor-apprenticeship-tracker';
  version: 1;
  exportedAt: string;
  applications: AppRecord[];
  checklist: ChecklistItem[];
  profile: Profile;
}
