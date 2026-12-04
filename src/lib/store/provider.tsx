'use client';

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { getSupabase, supabaseConfigured } from '../supabase/client';
import { todayLondon, type IsoDay } from '../dates';
import { emptyRecord } from './defaults';
import { readLastUser } from './local';
import { createRemote } from './remote';
import { ProgressStore } from './store';
import type { AppRecord, StoreState } from './types';

const StoreContext = createContext<ProgressStore | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => new ProgressStore());

  useEffect(() => {
    // 1. Instant local state: cached account if we were signed in, else guest data.
    const last = supabaseConfigured ? readLastUser() : null;
    if (!(last && store.loadAccountFromCache(last))) store.loadGuest();

    // 2. Confirm the session (if accounts are configured) and attach the server.
    let cancelled = false;
    let authUnsub: (() => void) | null = null;
    void getSupabase().then((sb) => {
      if (!sb || cancelled) {
        if (!sb && store.getSnapshot().mode === 'account') store.loadGuest();
        return;
      }
      const handle = (user: { id: string; email?: string | null } | null) => {
        const s = store.getSnapshot();
        if (user) {
          if (s.mode !== 'account' || s.userId !== user.id || !store.hasRemote()) {
            void store.attachAccount({ id: user.id, email: user.email ?? null }, createRemote(sb, user.id));
          }
        } else if (s.mode === 'account') {
          store.signOutLocal();
        }
      };
      void sb.auth.getSession().then(({ data }) => handle(data.session?.user ?? null));
      const { data } = sb.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') handle(session?.user ?? null);
      });
      authUnsub = () => data.subscription.unsubscribe();
    });

    const onOnline = () => store.onOnline();
    const onOffline = () => store.onOffline();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void store.refresh();
      else store.persistNow();
    };
    const onUnload = () => {
      store.persistNow();
      void store.flush();
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pagehide', onUnload);
    return () => {
      cancelled = true;
      authUnsub?.();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pagehide', onUnload);
    };
  }, [store]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): ProgressStore {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore must be used inside <ProgressProvider>');
  return s;
}

/** Subscribe to the whole state. Slices are immutable, so select and memoise downstream. */
export function useProgress(): StoreState {
  const store = useStore();
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}

export function useApp(firmId: string): AppRecord {
  const state = useProgress();
  return state.applications[firmId] ?? emptyRecord(firmId);
}

/* ---------------------------------------------------------------------- */
/* Today (Europe/London). Null on the server and during hydration so a    */
/* statically built page never shows the build date as "today".           */
/* ---------------------------------------------------------------------- */

function subscribeToday(cb: () => void): () => void {
  const id = window.setInterval(cb, 60_000);
  document.addEventListener('visibilitychange', cb);
  return () => {
    window.clearInterval(id);
    document.removeEventListener('visibilitychange', cb);
  };
}

export function useToday(): IsoDay | null {
  return useSyncExternalStore(subscribeToday, () => todayLondon(), () => null);
}
