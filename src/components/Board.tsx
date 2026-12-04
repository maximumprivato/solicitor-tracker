'use client';

import { memo, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { GripVertical, StickyNote } from 'lucide-react';
import { STAGES, getFirm } from '@/lib/firms';
import { DEFAULT_FILTERS } from '@/lib/filters';
import { formatDay, isIsoDate } from '@/lib/dates';
import { highestStage } from '@/lib/stages';
import { useProgress, useStore } from '@/lib/store/provider';
import { OUTCOMES, type AppRecord, type Outcome } from '@/lib/store/types';
import type { Firm } from '@/lib/schema';
import { cn } from '@/lib/utils';
import { useFilteredFirms, useFilters } from '@/hooks/useFilters';
import { DeadlineText } from './Deadline';
import { FilterBar } from './FilterBar';
import { EmptyState, Skeleton } from './Section';
import { Button, buttonVariants } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from './ui/sonner';

/** Column keys: "short" (starred, nothing ticked), "s0".."s6" (highest stage ticked), "outcome". */
/** Drop where the pointer is; keyboard drags fall back to overlap. */
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
};

type ColumnKey = 'short' | `s${number}` | 'outcome';
const COLUMNS: { key: ColumnKey; label: string }[] = [{ key: 'short', label: 'Shortlisted' }, ...STAGES.map((s, i) => ({ key: `s${i}` as ColumnKey, label: s })), { key: 'outcome', label: 'Outcome' }];

function columnOf(a: AppRecord): ColumnKey | null {
  if (a.outcome) return 'outcome';
  const h = highestStage(a.stages);
  if (h >= 0) return `s${h}`;
  return a.favourite ? 'short' : null;
}

/** The next dated thing for a card: deadline, my target or an upcoming prep event. */
function nextThing(firm: Firm, app: AppRecord, today: string): React.ReactNode {
  const candidates: { date: string; label: string }[] = [];
  if (isIsoDate(app.myDeadline) && app.myDeadline >= today) candidates.push({ date: app.myDeadline, label: 'My target' });
  for (const e of firm.prep?.events ?? []) if (isIsoDate(e.date) && e.date >= today) candidates.push({ date: e.date, label: e.name });
  const ev = candidates.sort((a, b) => a.date.localeCompare(b.date))[0];
  const deadlineUpcoming = isIsoDate(firm.deadline) && firm.deadline >= today;
  if (deadlineUpcoming && (!ev || firm.deadline! <= ev.date) && !app.outcome && highestStage(app.stages) < 1) return <DeadlineText deadline={firm.deadline} today={today} compact />;
  if (ev)
    return (
      <span className="text-muted">
        <span className="tnum">{formatDay(ev.date)}</span> · {ev.label}
      </span>
    );
  return null;
}

function MoveSelect({ firm, column, onOutcome }: { firm: Firm; column: ColumnKey; onOutcome: (firmId: string) => void }) {
  const store = useStore();
  return (
    <Select
      value={column}
      onValueChange={(v) => {
        if (v === 'outcome') onOutcome(firm.id);
        else store.moveToStage(firm.id, v === 'short' ? -1 : Number(v.slice(1)));
      }}
    >
      <SelectTrigger className="h-11 w-full text-sm" aria-label={`Move ${firm.name} to column`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {COLUMNS.map((c) => (
          <SelectItem key={c.key} value={c.key}>
            {c.key === 'outcome' ? 'Outcome…' : c.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const Card = memo(function Card({ firm, app, column, today, onOutcome, overlay = false }: { firm: Firm; app: AppRecord; column: ColumnKey; today: string; onOutcome: (id: string) => void; overlay?: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: firm.id, disabled: overlay });
  const thing = nextThing(firm, app, today);
  return (
    <div ref={overlay ? undefined : setNodeRef} className={cn('rounded-lg border border-line bg-bg p-3', isDragging && 'opacity-40', overlay && 'shadow-xl ring-2 ring-ink')} data-testid={`board-card-${firm.id}`}>
      <div className="flex items-start gap-1">
        <button
          type="button"
          className="-ml-2 -mt-2 inline-flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted hover:bg-soft active:cursor-grabbing"
          aria-label={`Drag ${firm.name}`}
          {...listeners}
          {...attributes}
        >
          <GripVertical className="h-4 w-4" aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <Link href={`/firms/${firm.id}?tab=progress`} scroll={false} className="font-semibold leading-snug hover:underline">
            {firm.name}
          </Link>
          {app.outcome && <div className="text-sm font-semibold">{app.outcome}</div>}
          {thing && <div className="mt-0.5 text-[13px]">{thing}</div>}
        </div>
        {app.notes.trim() && (
          <span title="Has notes" className="mt-0.5 text-muted">
            <StickyNote className="h-4 w-4" aria-hidden />
            <span className="sr-only">Has notes</span>
          </span>
        )}
      </div>
      {!overlay && (
        <div className="mt-2">
          <MoveSelect firm={firm} column={column} onOutcome={onOutcome} />
        </div>
      )}
    </div>
  );
});

function Column({ col, children, count }: { col: (typeof COLUMNS)[number]; children: React.ReactNode; count: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: col.key });
  return (
    <section ref={setNodeRef} aria-label={`${col.label}, ${count} firm${count === 1 ? '' : 's'}`} className={cn('flex w-[264px] shrink-0 flex-col rounded-lg bg-soft p-2 transition-colors', isOver && 'bg-accent-tint ring-2 ring-accent')}>
      <h2 className="flex items-baseline justify-between px-1 pb-2 pt-1">
        <span className="font-display text-lg font-extrabold uppercase leading-tight">{col.label}</span>
        <span className="tnum text-sm text-muted">{count}</span>
      </h2>
      <div className="flex min-h-24 flex-col gap-2">{children}</div>
    </section>
  );
}

export function Board() {
  const [filters, setFilters] = useFilters('/board');
  const { firms, counts, ctx } = useFilteredFirms(filters);
  const state = useProgress();
  const store = useStore();
  const [dragId, setDragId] = useState<string | null>(null);
  const [outcomeFor, setOutcomeFor] = useState<string | null>(null);
  const [pick, setPick] = useState<Outcome>('Offer accepted');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const columns = useMemo(() => {
    const map = new Map<ColumnKey, { firm: Firm; app: AppRecord }[]>(COLUMNS.map((c) => [c.key, []]));
    for (const firm of firms) {
      const app = state.applications[firm.id];
      if (!app) continue;
      const col = columnOf(app);
      if (col) map.get(col)?.push({ firm, app });
    }
    return map;
  }, [firms, state.applications]);
  const tracked = Array.from(columns.values()).reduce((n, l) => n + l.length, 0);
  const totalTracked = Object.values(state.applications).filter((a) => columnOf(a)).length;

  const onDragStart = (e: DragStartEvent) => setDragId(String(e.active.id));
  const onDragEnd = (e: DragEndEvent) => {
    setDragId(null);
    const firmId = String(e.active.id);
    const to = e.over?.id as ColumnKey | undefined;
    if (!to) return;
    const app = store.getApp(firmId);
    if (columnOf(app) === to) return;
    if (to === 'outcome') return setOutcomeFor(firmId);
    const before = app;
    store.moveToStage(firmId, to === 'short' ? -1 : Number(to.slice(1)));
    const name = getFirm(firmId)?.name ?? 'Firm';
    toast(`${name} moved to ${COLUMNS.find((c) => c.key === to)?.label}`, {
      duration: 4000,
      action: {
        label: 'Undo',
        onClick: () => {
          store.restoreStages(firmId, before.stages);
          if (before.outcome) store.setOutcome(firmId, before.outcome);
        },
      },
    });
  };

  const ready = state.hydrated && ctx;
  const dragged = dragId ? getFirm(dragId) : null;
  const outcomeFirm = outcomeFor ? getFirm(outcomeFor) : null;

  return (
    <div>
      <FilterBar filters={filters} setFilters={setFilters} counts={counts} shown={ready ? tracked : 0} />
      <div className="mt-4">
        {!ready ? (
          <Skeleton className="h-80" />
        ) : totalTracked === 0 ? (
          <EmptyState
            action={
              <Link href="/firms" className={buttonVariants({ variant: 'primary' })}>
                Go to Firms
              </Link>
            }
          >
            No favourites yet. Star firms on the Firms page to build your shortlist.
          </EmptyState>
        ) : (
          <>
            {tracked < totalTracked && (
              <p className="mb-3 text-sm text-muted">
                {totalTracked - tracked} tracked firm{totalTracked - tracked === 1 ? ' is' : 's are'} hidden by the filters.{' '}
                <button type="button" className="underline underline-offset-2" onClick={() => setFilters(DEFAULT_FILTERS)}>
                  Clear filters
                </button>
              </p>
            )}
            <DndContext sensors={sensors} collisionDetection={collision} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragId(null)}>
              <div className="relative -mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0" tabIndex={-1}>
                <div className="flex items-start gap-3">
                  {COLUMNS.map((col) => {
                    const list = columns.get(col.key) ?? [];
                    return (
                      <Column key={col.key} col={col} count={list.length}>
                        {list.map(({ firm, app }) => (
                          <Card key={firm.id} firm={firm} app={app} column={col.key} today={ctx.today} onOutcome={setOutcomeFor} />
                        ))}
                      </Column>
                    );
                  })}
                </div>
              </div>
              <DragOverlay>{dragged && state.applications[dragged.id] ? <Card firm={dragged} app={state.applications[dragged.id]} column="short" today={ctx.today} onOutcome={() => {}} overlay /> : null}</DragOverlay>
            </DndContext>
          </>
        )}
      </div>

      <Dialog open={Boolean(outcomeFirm)} onOpenChange={(o) => !o && setOutcomeFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Outcome for {outcomeFirm?.name}</DialogTitle>
            <DialogDescription>Your ticked stages stay as they are.</DialogDescription>
          </DialogHeader>
          <fieldset className="flex flex-col">
            <legend className="sr-only">Outcome</legend>
            {OUTCOMES.map((o) => (
              <label key={o} className="flex min-h-11 cursor-pointer items-center gap-3 border-t border-line first:border-t-0">
                <input type="radio" name="outcome" value={o} checked={pick === o} onChange={() => setPick(o)} className="size-5 accent-[rgb(var(--ink))]" />
                {o}
              </label>
            ))}
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOutcomeFor(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (outcomeFor) store.setOutcome(outcomeFor, pick);
                setOutcomeFor(null);
              }}
            >
              Save outcome
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
