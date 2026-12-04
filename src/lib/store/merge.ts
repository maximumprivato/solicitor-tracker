import type { Snapshot } from './types';

export interface MergeResult {
  snapshot: Snapshot;
  changedApps: string[];
  changedItems: string[];
  profileChanged: boolean;
}

const newer = (a: string, b: string) => Date.parse(a) > Date.parse(b);

/** Merge `incoming` into `base`. Where both have a record, the newer updatedAt wins. */
export function mergeSnapshots(base: Snapshot, incoming: Snapshot): MergeResult {
  const applications = { ...base.applications };
  const checklist = { ...base.checklist };
  const changedApps: string[] = [];
  const changedItems: string[] = [];

  for (const [id, rec] of Object.entries(incoming.applications)) {
    const cur = applications[id];
    if (!cur || newer(rec.updatedAt, cur.updatedAt)) {
      applications[id] = rec;
      changedApps.push(id);
    }
  }
  for (const [id, item] of Object.entries(incoming.checklist)) {
    const cur = checklist[id];
    if (!cur || newer(item.updatedAt, cur.updatedAt)) {
      checklist[id] = item;
      changedItems.push(id);
    }
  }
  const profileChanged = newer(incoming.profile.updatedAt, base.profile.updatedAt);
  const profile = profileChanged ? incoming.profile : base.profile;
  return { snapshot: { applications, checklist, profile }, changedApps, changedItems, profileChanged };
}
