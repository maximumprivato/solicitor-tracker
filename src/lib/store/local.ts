import { defaultProfile, emptyQueue, emptySnapshot } from './defaults';
import type { QueueState, Snapshot, Theme } from './types';

const GUEST_KEY = 'sat:guest:v1';
const ACCOUNT_KEY = (uid: string) => `sat:account:${uid}:v1`;
const QUEUE_KEY = (uid: string) => `sat:queue:${uid}:v1`;
const IMPORT_KEY = (uid: string) => `sat:import-decided:${uid}`;
const LAST_USER_KEY = 'sat:last-user';
export const THEME_KEY = 'sat:theme';

function read<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the in-memory state still works */
  }
}

function remove(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** Fill any fields missing from older saved data. */
export function normaliseSnapshot(s: Partial<Snapshot> | null): Snapshot {
  const base = emptySnapshot();
  if (!s) return base;
  return {
    applications: s.applications ?? {},
    checklist: s.checklist ?? {},
    profile: { ...defaultProfile(), ...(s.profile ?? {}) },
  };
}

export const readGuest = () => normaliseSnapshot(read<Snapshot>(GUEST_KEY));
export const writeGuest = (s: Snapshot) => write(GUEST_KEY, s);
export const clearGuest = () => remove(GUEST_KEY);

export const readAccountCache = (uid: string) => {
  const s = read<Snapshot>(ACCOUNT_KEY(uid));
  return s ? normaliseSnapshot(s) : null;
};
export const writeAccountCache = (uid: string, s: Snapshot) => write(ACCOUNT_KEY(uid), s);
export const clearAccountCache = (uid: string) => {
  remove(ACCOUNT_KEY(uid));
  remove(QUEUE_KEY(uid));
};

export const readQueue = (uid: string): QueueState => ({ ...emptyQueue(), ...(read<QueueState>(QUEUE_KEY(uid)) ?? {}) });
export const writeQueue = (uid: string, q: QueueState) => write(QUEUE_KEY(uid), q);

export const importDecided = (uid: string) => read<boolean>(IMPORT_KEY(uid)) === true;
export const markImportDecided = (uid: string) => write(IMPORT_KEY(uid), true);

export const readLastUser = () => read<{ id: string; email: string | null }>(LAST_USER_KEY);
export const writeLastUser = (u: { id: string; email: string | null } | null) => (u ? write(LAST_USER_KEY, u) : remove(LAST_USER_KEY));

export const writeThemePreference = (t: Theme) => write(THEME_KEY, t);
