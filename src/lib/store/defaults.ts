import { DEFAULT_NEARBY_CITIES } from '../firms';
import { emptyStages } from '../stages';
import type { AppRecord, Profile, QueueState, Snapshot, StoreState } from './types';

export const EPOCH = '1970-01-01T00:00:00.000Z';

export function defaultProfile(): Profile {
  return {
    displayName: '',
    homeTown: 'Southend-on-Sea',
    predictedGrades: '',
    defaultView: 'table',
    reminderDays: 7,
    nearbyCities: [...DEFAULT_NEARBY_CITIES],
    theme: 'system',
    remindersOptIn: false,
    icsToken: null,
    updatedAt: EPOCH,
  };
}

export function emptyRecord(firmId: string): AppRecord {
  return { firmId, favourite: false, stages: emptyStages(), outcome: null, notes: '', priority: null, myDeadline: null, drafts: {}, updatedAt: EPOCH };
}

export function emptySnapshot(): Snapshot {
  return { applications: {}, checklist: {}, profile: defaultProfile() };
}

export function isEmptySnapshot(s: Snapshot): boolean {
  const meaningfulApp = Object.values(s.applications).some(
    (a) => a.favourite || a.stages.some(Boolean) || a.outcome || a.notes.trim() || a.priority || a.myDeadline || Object.values(a.drafts).some((d) => d.trim()),
  );
  return !meaningfulApp && Object.keys(s.checklist).length === 0;
}

export function emptyQueue(): QueueState {
  return { apps: [], items: [], deletedItems: [], profile: false, resetAll: false };
}

export function queueIsEmpty(q: QueueState): boolean {
  return !q.apps.length && !q.items.length && !q.deletedItems.length && !q.profile && !q.resetAll;
}

export function mergeQueues(a: QueueState, b: QueueState): QueueState {
  const deleted = new Set([...a.deletedItems, ...b.deletedItems]);
  return {
    apps: Array.from(new Set([...a.apps, ...b.apps])),
    items: Array.from(new Set([...a.items, ...b.items])).filter((id) => !deleted.has(id)),
    deletedItems: Array.from(deleted),
    profile: a.profile || b.profile,
    resetAll: a.resetAll || b.resetAll,
  };
}

export const SERVER_STATE: StoreState = {
  ...emptySnapshot(),
  hydrated: false,
  mode: 'guest',
  userId: null,
  email: null,
  saveStatus: 'idle',
  lastSavedAt: null,
  syncError: null,
  pendingImport: null,
};
