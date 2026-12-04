import { normaliseStages, setStage as setStageFn, setStagesTo } from '../stages';
import { uuid } from '../utils';
import { defaultProfile, emptyQueue, emptyRecord, emptySnapshot, isEmptySnapshot, mergeQueues, queueIsEmpty, SERVER_STATE } from './defaults';
import * as local from './local';
import { mergeSnapshots } from './merge';
import type { RemoteAdapter, RemoteSnapshot } from './remote';
import type { AppRecord, ChecklistItem, ExportFile, Outcome, Priority, Profile, QueueState, Snapshot, StoreState } from './types';

type Listener = () => void;

const FLUSH_DELAY_MS = 600;
const RETRY_DELAY_MS = 10_000;
const GUEST_WRITE_DELAY_MS = 200;

const now = () => new Date().toISOString();
const isOnline = () => typeof navigator === 'undefined' || navigator.onLine !== false;

/**
 * Client-side progress store.
 *
 * Every mutation updates memory immediately (optimistic) and is persisted to
 * localStorage. In account mode the changed keys go into a write queue that is
 * flushed to Supabase after ~600 ms of quiet, so rapid changes are batched.
 * The queue itself is stored in localStorage, so writes made offline survive
 * a reload and are sent when the connection returns.
 */
export class ProgressStore {
  private state: StoreState = SERVER_STATE;
  private listeners = new Set<Listener>();
  private queue: QueueState = emptyQueue();
  private remote: RemoteAdapter | null = null;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private guestTimer: ReturnType<typeof setTimeout> | null = null;
  private flushing = false;
  private unsubscribeRemote: (() => void) | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;

  /* ------------------------------------------------------------------ */
  /* React wiring                                                        */
  /* ------------------------------------------------------------------ */

  subscribe = (l: Listener): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  getSnapshot = (): StoreState => this.state;
  getServerSnapshot = (): StoreState => SERVER_STATE;

  private set(patch: Partial<StoreState>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  private snapshot(): Snapshot {
    const { applications, checklist, profile } = this.state;
    return { applications, checklist, profile };
  }

  hasRemote(): boolean {
    return this.remote !== null;
  }

  hasPendingWrites(): boolean {
    return !queueIsEmpty(this.queue);
  }

  /* ------------------------------------------------------------------ */
  /* Lifecycle                                                           */
  /* ------------------------------------------------------------------ */

  loadGuest(): void {
    this.detachRemote();
    this.queue = emptyQueue();
    const snap = local.readGuest();
    this.set({ ...snap, hydrated: true, mode: 'guest', userId: null, email: null, saveStatus: 'local', lastSavedAt: null, syncError: null, pendingImport: null });
  }

  /** Show the cached account state instantly (before the session is confirmed). */
  loadAccountFromCache(user: { id: string; email: string | null }): boolean {
    const cached = local.readAccountCache(user.id);
    if (!cached) return false;
    this.queue = local.readQueue(user.id);
    this.set({ ...cached, hydrated: true, mode: 'account', userId: user.id, email: user.email, saveStatus: queueIsEmpty(this.queue) ? 'saved' : isOnline() ? 'saving' : 'offline', pendingImport: null });
    return true;
  }

  async attachAccount(user: { id: string; email: string | null }, remote: RemoteAdapter): Promise<void> {
    if (this.state.mode !== 'account' || this.state.userId !== user.id) {
      if (!this.loadAccountFromCache(user)) {
        this.queue = local.readQueue(user.id);
        this.set({ ...emptySnapshot(), hydrated: true, mode: 'account', userId: user.id, email: user.email, saveStatus: 'saving', pendingImport: null });
      }
    } else {
      this.set({ email: user.email });
    }
    local.writeLastUser(user);
    this.detachRemote();
    this.remote = remote;
    this.unsubscribeRemote = remote.subscribe(() => this.scheduleRefresh());

    await this.refresh();

    const guest = local.readGuest();
    if (!isEmptySnapshot(guest) && !local.importDecided(user.id)) this.set({ pendingImport: guest });
    if (!queueIsEmpty(this.queue)) this.scheduleFlush(0);
  }

  /** Called on sign-out: forget this device's copy of the account. */
  signOutLocal(): void {
    const uid = this.state.userId;
    if (uid) local.clearAccountCache(uid);
    local.writeLastUser(null);
    this.loadGuest();
  }

  private detachRemote(): void {
    this.unsubscribeRemote?.();
    this.unsubscribeRemote = null;
    this.remote = null;
    if (this.flushTimer) clearTimeout(this.flushTimer);
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
  }

  private scheduleRefresh(): void {
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    this.refreshTimer = setTimeout(() => void this.refresh(), 400);
  }

  /** Pull the server copy and reconcile it with local, keeping unsent local changes. */
  async refresh(): Promise<void> {
    const remote = this.remote;
    if (!remote || this.state.mode !== 'account' || !isOnline()) return;
    try {
      const r = await remote.fetchAll();
      if (this.remote !== remote) return; // signed out meanwhile
      this.applyRemote(r);
    } catch {
      if (!isOnline()) this.set({ saveStatus: 'offline' });
    }
  }

  private applyRemote(r: RemoteSnapshot): void {
    const q = this.queue;
    if (q.resetAll) return; // a reset is still being sent; server data is about to be deleted
    const applications: Record<string, AppRecord> = { ...r.applications };
    for (const id of q.apps) {
      const mine = this.state.applications[id];
      if (mine) applications[id] = mine;
    }
    const checklist: Record<string, ChecklistItem> = { ...r.checklist };
    for (const id of q.deletedItems) delete checklist[id];
    for (const id of q.items) {
      const mine = this.state.checklist[id];
      if (mine) checklist[id] = mine;
    }
    let profile: Profile;
    if (q.profile || !r.profile) {
      profile = this.state.profile;
      if (!r.profile) this.enqueue({ profile: true }); // first sign-in: create the row
    } else {
      profile = r.profile;
    }
    this.set({ applications, checklist, profile });
    this.persistLocal();
  }

  /* ------------------------------------------------------------------ */
  /* Persistence and sync                                                */
  /* ------------------------------------------------------------------ */

  private persistLocal(): void {
    const { mode, userId } = this.state;
    if (mode === 'guest') {
      if (this.guestTimer) clearTimeout(this.guestTimer);
      this.guestTimer = setTimeout(() => local.writeGuest(this.snapshot()), GUEST_WRITE_DELAY_MS);
    } else if (userId) {
      local.writeAccountCache(userId, this.snapshot());
      local.writeQueue(userId, this.queue);
    }
  }

  /** Write guest data immediately (used before page unload). */
  persistNow(): void {
    if (this.state.mode === 'guest') {
      if (this.guestTimer) clearTimeout(this.guestTimer);
      local.writeGuest(this.snapshot());
    }
  }

  private enqueue(change: Partial<QueueState>): void {
    if (this.state.mode !== 'account') return;
    this.queue = mergeQueues(this.queue, { ...emptyQueue(), ...change });
    if (change.items?.length) {
      // re-adding an item cancels a pending delete of it
      this.queue.deletedItems = this.queue.deletedItems.filter((id) => !change.items?.includes(id));
    }
    this.scheduleFlush();
  }

  private scheduleFlush(delay = FLUSH_DELAY_MS): void {
    if (this.state.mode !== 'account') return;
    if (this.flushTimer) clearTimeout(this.flushTimer);
    if (!isOnline()) {
      this.set({ saveStatus: 'offline' });
      return;
    }
    if (this.state.saveStatus !== 'saving') this.set({ saveStatus: 'saving' });
    this.flushTimer = setTimeout(() => void this.flush(), delay);
  }

  /** Send queued changes. Safe to call any time; concurrent calls coalesce. */
  async flush(): Promise<void> {
    const remote = this.remote;
    if (!remote || this.state.mode !== 'account') return;
    if (this.flushing) return;
    if (queueIsEmpty(this.queue)) {
      if (this.state.saveStatus !== 'saved') this.set({ saveStatus: 'saved' });
      return;
    }
    if (!isOnline()) {
      this.set({ saveStatus: 'offline' });
      return;
    }
    this.flushing = true;
    const q = this.queue;
    this.queue = emptyQueue();
    this.set({ saveStatus: 'saving' });
    try {
      if (q.resetAll) await remote.deleteAll();
      const apps = q.apps.map((id) => this.state.applications[id]).filter((a): a is AppRecord => Boolean(a));
      if (apps.length) await remote.upsertApps(apps);
      if (q.deletedItems.length) await remote.deleteItems(q.deletedItems);
      const items = q.items.map((id) => this.state.checklist[id]).filter((i): i is ChecklistItem => Boolean(i));
      if (items.length) await remote.upsertItems(items);
      if (q.profile) await remote.upsertProfile(this.state.profile);
      this.set({ saveStatus: queueIsEmpty(this.queue) ? 'saved' : 'saving', lastSavedAt: now(), syncError: null });
    } catch (err) {
      this.queue = mergeQueues(q, this.queue);
      this.set({ saveStatus: isOnline() ? 'error' : 'offline', syncError: err instanceof Error ? err.message : String(err) });
      if (this.flushTimer) clearTimeout(this.flushTimer);
      this.flushTimer = setTimeout(() => void this.flush(), RETRY_DELAY_MS);
    } finally {
      this.flushing = false;
      if (this.state.userId) local.writeQueue(this.state.userId, this.queue);
    }
    if (!queueIsEmpty(this.queue) && this.state.saveStatus !== 'error') this.scheduleFlush();
  }

  onOnline(): void {
    if (this.state.mode !== 'account') return;
    void this.flush().then(() => this.refresh());
  }

  onOffline(): void {
    if (this.state.mode === 'account') this.set({ saveStatus: 'offline' });
  }

  /* ------------------------------------------------------------------ */
  /* Application mutations                                               */
  /* ------------------------------------------------------------------ */

  getApp(firmId: string): AppRecord {
    return this.state.applications[firmId] ?? emptyRecord(firmId);
  }

  private updateApp(firmId: string, fn: (r: AppRecord) => AppRecord): void {
    const next = { ...fn(this.getApp(firmId)), firmId, updatedAt: now() };
    this.set({ applications: { ...this.state.applications, [firmId]: next } });
    this.enqueue({ apps: [firmId] });
    this.persistLocal();
  }

  /** Returns the new favourite value. Starring a firm for the first time seeds its checklist. */
  toggleFavourite(firmId: string, seedLabels: () => string[] = () => []): boolean {
    const existed = Boolean(this.state.applications[firmId]);
    const value = !this.getApp(firmId).favourite;
    this.updateApp(firmId, (r) => ({ ...r, favourite: value }));
    if (value && !existed) this.seedChecklist(firmId, seedLabels());
    return value;
  }

  setStage(firmId: string, index: number, value: boolean): boolean[] {
    const previous = this.getApp(firmId).stages;
    this.updateApp(firmId, (r) => ({ ...r, stages: setStageFn(r.stages, index, value) }));
    return previous;
  }

  restoreStages(firmId: string, stages: boolean[]): void {
    this.updateApp(firmId, (r) => ({ ...r, stages: normaliseStages(stages) }));
  }

  /** Board column: −1 = shortlist (no stages), 0..6 = stage. Clears any outcome. */
  moveToStage(firmId: string, index: number): void {
    this.updateApp(firmId, (r) => ({ ...r, stages: setStagesTo(index), outcome: null, favourite: index === -1 ? true : r.favourite }));
  }

  setOutcome(firmId: string, outcome: Outcome | null): void {
    this.updateApp(firmId, (r) => ({ ...r, outcome }));
  }
  setPriority(firmId: string, priority: Priority | null): void {
    this.updateApp(firmId, (r) => ({ ...r, priority }));
  }
  setMyDeadline(firmId: string, myDeadline: string | null): void {
    this.updateApp(firmId, (r) => ({ ...r, myDeadline }));
  }
  setNotes(firmId: string, notes: string): void {
    this.updateApp(firmId, (r) => ({ ...r, notes }));
  }
  setDraft(firmId: string, key: string, text: string): void {
    this.updateApp(firmId, (r) => ({ ...r, drafts: { ...r.drafts, [key]: text } }));
  }

  /* ------------------------------------------------------------------ */
  /* Checklist                                                           */
  /* ------------------------------------------------------------------ */

  itemsFor(firmId: string): ChecklistItem[] {
    return Object.values(this.state.checklist)
      .filter((i) => i.firmId === firmId)
      .sort((a, b) => a.position - b.position || a.createdAt.localeCompare(b.createdAt));
  }

  private putItems(items: ChecklistItem[]): void {
    const checklist = { ...this.state.checklist };
    for (const i of items) checklist[i.id] = i;
    this.set({ checklist });
    this.enqueue({ items: items.map((i) => i.id) });
    this.persistLocal();
  }

  addItem(firmId: string, label: string): void {
    const text = label.trim();
    if (!text) return;
    const existing = this.itemsFor(firmId);
    const t = now();
    this.putItems([{ id: uuid(), firmId, label: text, done: false, position: (existing.at(-1)?.position ?? -1) + 1, createdAt: t, updatedAt: t }]);
  }

  seedChecklist(firmId: string, labels: string[]): number {
    if (!labels.length || this.itemsFor(firmId).length) return 0;
    const t = now();
    this.putItems(labels.map((label, position) => ({ id: uuid(), firmId, label, done: false, position, createdAt: t, updatedAt: t })));
    return labels.length;
  }

  updateItem(id: string, patch: Partial<Pick<ChecklistItem, 'label' | 'done'>>): void {
    const item = this.state.checklist[id];
    if (!item) return;
    this.putItems([{ ...item, ...patch, updatedAt: now() }]);
  }

  deleteItem(id: string): ChecklistItem | null {
    const item = this.state.checklist[id];
    if (!item) return null;
    const checklist = { ...this.state.checklist };
    delete checklist[id];
    this.set({ checklist });
    if (this.state.mode === 'account') {
      this.queue = { ...this.queue, items: this.queue.items.filter((x) => x !== id) };
      this.enqueue({ deletedItems: [id] });
    }
    this.persistLocal();
    return item;
  }

  restoreItem(item: ChecklistItem): void {
    this.putItems([{ ...item, updatedAt: now() }]);
  }

  moveItem(id: string, direction: -1 | 1): void {
    const item = this.state.checklist[id];
    if (!item) return;
    const list = this.itemsFor(item.firmId);
    const idx = list.findIndex((i) => i.id === id);
    const swap = list[idx + direction];
    if (!swap) return;
    // Re-number the whole list so positions stay unique.
    const reordered = [...list];
    reordered[idx] = swap;
    reordered[idx + direction] = item;
    const t = now();
    const changed = reordered.filter((i, position) => i.position !== position).map((i) => ({ ...i, position: reordered.indexOf(i), updatedAt: t }));
    this.putItems(changed);
  }

  /* ------------------------------------------------------------------ */
  /* Profile, import / export, reset                                     */
  /* ------------------------------------------------------------------ */

  updateProfile(patch: Partial<Omit<Profile, 'updatedAt'>>): void {
    this.set({ profile: { ...this.state.profile, ...patch, updatedAt: now() } });
    this.enqueue({ profile: true });
    this.persistLocal();
  }

  resetProgress(): void {
    this.set({ applications: {}, checklist: {} });
    if (this.state.mode === 'account') {
      this.queue = { ...emptyQueue(), profile: this.queue.profile, resetAll: true };
      this.scheduleFlush(0);
    }
    this.persistLocal();
  }

  exportData(): ExportFile {
    return {
      app: 'solicitor-apprenticeship-tracker',
      version: 1,
      exportedAt: now(),
      applications: Object.values(this.state.applications),
      checklist: Object.values(this.state.checklist),
      profile: this.state.profile,
    };
  }

  /** Merge a snapshot in; where both sides have a record, the newer updatedAt wins. */
  mergeIn(incoming: Snapshot): { apps: number; items: number } {
    const { snapshot, changedApps, changedItems, profileChanged } = mergeSnapshots(this.snapshot(), incoming);
    this.set({ ...snapshot });
    this.enqueue({ apps: changedApps, items: changedItems, profile: profileChanged });
    this.persistLocal();
    return { apps: changedApps.length, items: changedItems.length };
  }

  importFile(file: ExportFile): { apps: number; items: number } {
    const applications: Record<string, AppRecord> = {};
    for (const a of file.applications) applications[a.firmId] = { ...emptyRecord(a.firmId), ...a, stages: normaliseStages(a.stages) };
    const checklist: Record<string, ChecklistItem> = {};
    for (const i of file.checklist) checklist[i.id] = i;
    return this.mergeIn({ applications, checklist, profile: { ...defaultProfile(), ...file.profile, icsToken: this.state.profile.icsToken } });
  }

  acceptGuestImport(): { apps: number; items: number } {
    const pending = this.state.pendingImport;
    const uid = this.state.userId;
    if (!pending || !uid) return { apps: 0, items: 0 };
    // Profile settings from the guest session don't override the account's.
    const result = this.mergeIn({ ...pending, profile: { ...pending.profile, updatedAt: '1970-01-01T00:00:00.000Z' } });
    local.markImportDecided(uid);
    local.clearGuest();
    this.set({ pendingImport: null });
    return result;
  }

  declineGuestImport(): void {
    if (this.state.userId) local.markImportDecided(this.state.userId);
    this.set({ pendingImport: null });
  }
}
