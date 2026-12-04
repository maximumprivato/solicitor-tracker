'use client';

import { useProgress } from '@/lib/store/provider';
import { useFilteredFirms, useFilters } from '@/hooks/useFilters';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useProgressiveCount } from '@/hooks/useProgressiveCount';
import { DEFAULT_FILTERS } from '@/lib/filters';
import { emptyRecord } from '@/lib/store/defaults';
import { FilterBar } from './FilterBar';
import { FirmCard } from './FirmCard';
import { FirmTable } from './FirmTable';
import { EmptyState, Skeleton } from './Section';
import { Button } from './ui/button';

export function FirmsView() {
  const [filters, setFilters] = useFilters('/firms');
  const { firms, counts, ctx } = useFilteredFirms(filters);
  const state = useProgress();
  const wide = useMediaQuery('(min-width: 640px)');
  const ready = state.hydrated && ctx && wide !== null;
  const shownCards = useProgressiveCount(firms.length, 12);
  const useCards = wide === false || state.profile.defaultView === 'cards';

  return (
    <div>
      <FilterBar filters={filters} setFilters={setFilters} counts={counts} shown={ready ? firms.length : 0} />
      <div className="mt-4">
        {!ready ? (
          <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading firms">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : firms.length === 0 ? (
          <EmptyState
            action={
              <Button variant="outline" onClick={() => setFilters(DEFAULT_FILTERS)}>
                Clear all filters
              </Button>
            }
          >
            No firms match these filters.
          </EmptyState>
        ) : useCards ? (
          <ul aria-label="Firms" className="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
            {firms.slice(0, shownCards).map((f) => (
              <FirmCard key={f.id} firm={f} record={state.applications[f.id] ?? emptyRecord(f.id)} today={ctx.today} />
            ))}
          </ul>
        ) : (
          <FirmTable firms={firms} today={ctx.today} filters={filters} setFilters={setFilters} />
        )}
      </div>
    </div>
  );
}
