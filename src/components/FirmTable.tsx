'use client';

import { useProgressiveCount } from '@/hooks/useProgressiveCount';
import { memo, useCallback, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Firm } from '@/lib/schema';
import type { Filters, SortKey } from '@/lib/filters';
import { deriveStatus } from '@/lib/status';
import { APPLIED_INDEX, clearsLaterStages, isApplied } from '@/lib/stages';
import { useProgress, useStore } from '@/lib/store/provider';
import { emptyRecord } from '@/lib/store/defaults';
import type { AppRecord } from '@/lib/store/types';
import { cn, formatGbp } from '@/lib/utils';
import { getFirm } from '@/lib/firms';
import { suggestedChecklist } from '@/lib/checklist-seed';
import { AppliedCheckbox } from './AppliedCheckbox';
import { DeadlineText } from './Deadline';
import { PrepBadge, SchemePill, StatusPill } from './Pills';
import { StageProgress } from './StageProgress';
import { StarButton } from './StarButton';
import { toast } from './ui/sonner';

type SetFilters = (next: Filters | ((f: Filters) => Filters)) => void;

function SortHeader({ label, k, filters, setFilters, className }: { label: string; k: SortKey; filters: Filters; setFilters: SetFilters; className?: string }) {
  const active = filters.sort === k;
  // Deadline and name sort ascending; pay and progress sort descending.
  const dir = k === 'deadline' || k === 'name' ? 'ascending' : 'descending';
  return (
    <th scope="col" aria-sort={active ? dir : 'none'} className={cn('px-2 text-left', className)}>
      <button type="button" onClick={() => setFilters((f) => ({ ...f, sort: k }))} className={cn('inline-flex min-h-11 items-center gap-1 font-semibold', active ? 'text-ink' : 'text-muted hover:text-ink')}>
        {label}
        <span aria-hidden className="text-xs">
          {active ? (dir === 'ascending' ? '▲' : '▼') : ''}
        </span>
      </button>
    </th>
  );
}

const Row = memo(function Row({ firm, record, today, tabStop, onOpen }: { firm: Firm; record: AppRecord; today: string; tabStop: boolean; onOpen: (id: string) => void }) {
  const status = deriveStatus(firm, today);
  return (
    <tr
      tabIndex={tabStop ? 0 : -1}
      data-firm-id={firm.id}
      data-testid={`row-${firm.id}`}
      aria-label={firm.name}
      onClick={() => onOpen(firm.id)}
      className="cursor-pointer border-b border-line outline-none hover:bg-soft focus-visible:bg-soft focus-visible:shadow-[inset_3px_0_0_rgb(var(--ink))]"
    >
      <td className="py-1 pl-1">
        <StarButton firmId={firm.id} firmName={firm.name} />
      </td>
      <td className="py-2 pr-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link href={`/firms/${firm.id}`} scroll={false} onClick={(e) => e.stopPropagation()} tabIndex={-1} className="font-semibold leading-snug hover:underline">
            {firm.name}
          </Link>
          {firm.prep && <PrepBadge />}
        </div>
        <div className="mt-1 flex flex-wrap gap-1 2xl:hidden">
          <SchemePill scheme={firm.scheme} />
          <StatusPill status={status} className="md:hidden" />
        </div>
      </td>
      <td className="hidden px-2 py-2 2xl:table-cell">
        <SchemePill scheme={firm.scheme} />
      </td>
      <td className="hidden px-2 py-2 md:table-cell">
        <StatusPill status={status} />
      </td>
      <td className="px-2 py-2">
        <DeadlineText deadline={firm.deadline} today={today} />
      </td>
      <td className="hidden px-2 py-2 xl:table-cell">
        {firm.cities.length ? (
          <span title={firm.officesText ?? undefined}>
            {firm.cities.slice(0, 2).join(', ')}
            {firm.cities.length > 2 && <span className="text-muted"> +{firm.cities.length - 2}</span>}
          </span>
        ) : (
          <span className="text-muted">Unknown</span>
        )}
      </td>
      <td className="tnum hidden px-2 py-2 md:table-cell">{firm.salaryYear1Gbp ? formatGbp(firm.salaryYear1Gbp) : <span className="text-muted">Unknown</span>}</td>
      <td className="px-2 py-2">
        <StageProgress stages={record.stages} outcome={record.outcome} />
      </td>
      <td className="py-1 pr-1 text-center">
        <AppliedCheckbox firmId={firm.id} firmName={firm.name} />
      </td>
    </tr>
  );
});

export function FirmTable({ firms, today, filters, setFilters }: { firms: Firm[]; today: string; filters: Filters; setFilters: SetFilters }) {
  const router = useRouter();
  const store = useStore();
  const { applications } = useProgress();
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const shown = useProgressiveCount(firms.length);
  const tabStopId = activeId && firms.some((f) => f.id === activeId) ? activeId : firms[0]?.id;

  const onOpen = useCallback((id: string) => router.push(`/firms/${id}`, { scroll: false }), [router]);

  const onKeyDown = (e: KeyboardEvent<HTMLTableSectionElement>) => {
    const target = e.target as HTMLElement;
    const row = target.closest<HTMLTableRowElement>('tr[data-firm-id]');
    if (!row) return;
    const list = Array.from(bodyRef.current?.querySelectorAll<HTMLTableRowElement>('tr[data-firm-id]') ?? []);
    const idx = list.indexOf(row);
    const move = (to: number) => {
      e.preventDefault();
      const r = list[Math.max(0, Math.min(list.length - 1, to))];
      if (!r) return;
      setActiveId(r.dataset.firmId ?? null);
      r.focus();
    };
    if (e.key === 'ArrowDown') return move(idx + 1);
    if (e.key === 'ArrowUp') return move(idx - 1);
    if (target !== row) return; // let buttons and checkboxes handle their own keys
    if (e.key === 'Home') return move(0);
    if (e.key === 'End') return move(list.length - 1);
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const firm = getFirm(row.dataset.firmId ?? '');
    if (!firm) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      onOpen(firm.id);
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      const on = store.toggleFavourite(firm.id, () => suggestedChecklist(firm, today));
      toast(on ? `Starred ${firm.name}` : `Removed ${firm.name} from favourites`, { duration: 2000 });
    } else if (e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      const before = store.getApp(firm.id).stages;
      const applied = isApplied(before);
      store.setStage(firm.id, APPLIED_INDEX, !applied);
      if (applied && clearsLaterStages(before, APPLIED_INDEX)) {
        toast(`Unticked "Application sent" and later stages for ${firm.name}`, { action: { label: 'Undo', onClick: () => store.restoreStages(firm.id, before) }, duration: 6000 });
      } else {
        toast(applied ? `${firm.name}: marked not applied` : `${firm.name}: marked applied`, { duration: 2000 });
      }
    }
  };

  return (
    <div>
      <p id="table-help" className="sr-only">
        Use the up and down arrow keys to move between firms. Press Enter to open a firm, F to favourite it, A to toggle Applied.
      </p>
      <table className="w-full table-fixed border-collapse text-[15px]" aria-describedby="table-help">
        <caption className="sr-only">Law firms and your application progress</caption>
        <colgroup>
          <col className="w-12" />
          <col />
          <col className="hidden w-[124px] 2xl:table-column" />
          <col className="hidden w-[130px] md:table-column" />
          <col className="w-[136px]" />
          <col className="hidden w-[140px] xl:table-column" />
          <col className="hidden w-[92px] md:table-column" />
          <col className="w-[156px]" />
          <col className="w-[64px]" />
        </colgroup>
        <thead className="border-b-3 border-ink text-sm">
          <tr>
            <th scope="col" className="pl-1 text-left">
              <span className="sr-only">Favourite</span>
              <span aria-hidden className="pl-3 text-muted">
                ★
              </span>
            </th>
            <SortHeader label="Firm" k="name" filters={filters} setFilters={setFilters} />
            <th scope="col" className="hidden px-2 text-left font-semibold text-muted 2xl:table-cell">
              Scheme
            </th>
            <th scope="col" className="hidden px-2 text-left font-semibold text-muted md:table-cell">
              2027 status
            </th>
            <SortHeader label="Deadline" k="deadline" filters={filters} setFilters={setFilters} />
            <th scope="col" className="hidden px-2 text-left font-semibold text-muted xl:table-cell">
              Offices
            </th>
            <SortHeader label="Year-1 pay" k="pay" filters={filters} setFilters={setFilters} className="hidden md:table-cell" />
            <SortHeader label="Progress" k="progress" filters={filters} setFilters={setFilters} />
            <th scope="col" className="pr-1 text-center font-semibold text-muted">
              Applied
            </th>
          </tr>
        </thead>
        <tbody ref={bodyRef} onKeyDown={onKeyDown}>
          {firms.slice(0, shown).map((f) => (
            <Row key={f.id} firm={f} record={applications[f.id] ?? EMPTY(f.id)} today={today} tabStop={f.id === tabStopId} onOpen={onOpen} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Stable empty records so memoised rows don't re-render for untouched firms.
const emptyCache = new Map<string, AppRecord>();
function EMPTY(id: string): AppRecord {
  let r = emptyCache.get(id);
  if (!r) {
    r = emptyRecord(id);
    emptyCache.set(id, r);
  }
  return r;
}
