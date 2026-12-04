'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { FIRMS } from '@/lib/firms';
import { applyFilters, cityCounts, filtersToParams, parseFilters, type FilterContext, type Filters } from '@/lib/filters';
import { useProgress, useToday } from '@/lib/store/provider';
import type { Firm } from '@/lib/schema';

/**
 * Filter state is held in React state, so the list updates the moment a control
 * changes, and mirrored into the URL query string (history.replaceState) so a
 * view can be bookmarked or shared. Next.js doesn't reliably re-render on
 * replaceState, so the URL is only read on load and when a real navigation
 * changes it (a nav link, back/forward). While a firm drawer is open over the
 * page (URL is /firms/<id>), the filters for `basePath` are left as they were.
 */
export function useFilters(basePath: string): [Filters, (next: Filters | ((f: Filters) => Filters)) => void] {
  const pathname = usePathname();
  const params = useSearchParams();
  const [filters, setFilters] = useState<Filters>(() => parseFilters(params));
  const current = useRef(filters);
  current.current = filters;

  const key = params.toString();
  useEffect(() => {
    if (pathname !== basePath) return;
    const fromUrl = parseFilters(new URLSearchParams(window.location.search));
    const same = filtersToParams(fromUrl).toString() === filtersToParams(current.current).toString();
    if (!same) setFilters(fromUrl);
  }, [key, pathname, basePath]);

  const set = useCallback(
    (next: Filters | ((f: Filters) => Filters)) => {
      const value = typeof next === 'function' ? next(current.current) : next;
      current.current = value;
      setFilters(value);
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
