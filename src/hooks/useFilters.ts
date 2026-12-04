'use client';

import { useCallback, useMemo, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { FIRMS } from '@/lib/firms';
import { applyFilters, cityCounts, filtersToParams, parseFilters, type FilterContext, type Filters } from '@/lib/filters';
import { useProgress, useToday } from '@/lib/store/provider';
import type { Firm } from '@/lib/schema';

/**
 * Filter state lives in the URL query string. Updates use history.replaceState,
 * which Next.js syncs into useSearchParams without a server round trip.
 * While a firm drawer is open over the page (URL is /firms/<id>), the last
 * filters for `basePath` are kept so the list behind doesn't change.
 */
export function useFilters(basePath: string): [Filters, (next: Filters | ((f: Filters) => Filters)) => void] {
  const pathname = usePathname();
  const params = useSearchParams();
  const parsed = useMemo(() => parseFilters(params), [params]);
  const last = useRef<Filters>(parsed);
  if (pathname === basePath) last.current = parsed;
  const filters = pathname === basePath ? parsed : last.current;

  const set = useCallback(
    (next: Filters | ((f: Filters) => Filters)) => {
      const value = typeof next === 'function' ? next(last.current) : next;
      last.current = value;
      const p = filtersToParams(value, new URLSearchParams(window.location.search));
      const qs = p.toString();
      window.history.replaceState(window.history.state, '', `${basePath}${qs ? `?${qs}` : ''}`);
    },
    [basePath],
  );
  return [filters, set];
}

export function useFilterContext(): FilterContext | null {
  const state = useProgress();
  const today = useToday();
  return useMemo(() => {
    if (!today) return null;
    return { today, nearbyCities: state.profile.nearbyCities, progress: (id: string) => state.applications[id] };
  }, [today, state.profile.nearbyCities, state.applications]);
}

export function useFilteredFirms(filters: Filters): { firms: Firm[]; counts: Map<string, number>; ctx: FilterContext | null } {
  const ctx = useFilterContext();
  return useMemo(() => {
    if (!ctx) return { firms: [], counts: new Map(), ctx };
    return { firms: applyFilters(FIRMS, filters, ctx), counts: cityCounts(FIRMS, filters, ctx), ctx };
  }, [filters, ctx]);
}
