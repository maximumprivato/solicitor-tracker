'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { FIRMS, ALL_CITIES } from '@/lib/firms';
import { SCHEMES, STATUSES, type Scheme, type Status } from '@/lib/schema';
import {
  activeFilterCount,
  DEFAULT_FILTERS,
  LIST_LABELS,
  PAY_MAX,
  PAY_MIN,
  PAY_STEP,
  SORT_LABELS,
  WINDOW_LABELS,
  type DeadlineWindow,
  type Filters,
  type MyList,
  type SortKey,
} from '@/lib/filters';
import { useProgress } from '@/lib/store/provider';
import { cn, formatGbp } from '@/lib/utils';
import { schemeDescription, schemeLabel } from './Pills';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Sheet, SheetContent, SheetTitle, SheetTrigger, SheetClose } from './ui/sheet';
import { Slider } from './ui/slider';

type SetFilters = (next: Filters | ((f: Filters) => Filters)) => void;

function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function Chip({ pressed, onClick, children, className }: { pressed: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "relative inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full border px-3 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']",
        pressed ? 'border-ink bg-ink text-bg' : 'border-line bg-bg hover:border-ink',
        className,
      )}
    >
      {children}
    </button>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{children}</div>;
}

/* ------------------------------- Sections -------------------------------- */

function SchemeSection({ f, set }: { f: Filters; set: SetFilters }) {
  return (
    <fieldset>
      <legend className="sr-only">Scheme</legend>
      <FieldLabel>Scheme</FieldLabel>
      <div className="flex flex-wrap gap-2">
        {SCHEMES.map((s: Scheme) => (
          <Chip key={s} pressed={f.scheme.includes(s)} onClick={() => set((x) => ({ ...x, scheme: toggle(x.scheme, s) }))}>
            <span title={schemeDescription(s)}>{s === 'Yes' ? 'Yes (Level 7)' : s === 'Other' ? 'Other (paralegal first)' : s === 'No' ? 'No (TC only)' : s}</span>
          </Chip>
        ))}
      </div>
    </fieldset>
  );
}

function CheckRow({ checked, onChange, children, id }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; id: string }) {
  return (
    <div className="flex items-center">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} className="-ml-2.5" />
      <label htmlFor={id} className="flex min-h-11 flex-1 cursor-pointer items-center justify-between gap-2 text-[15px]">
        {children}
      </label>
    </div>
  );
}

function StatusSection({ f, set, idp }: { f: Filters; set: SetFilters; idp: string }) {
  return (
    <fieldset>
      <legend className="sr-only">2027 status</legend>
      <FieldLabel>2027 status</FieldLabel>
      {STATUSES.map((s: Status) => (
        <CheckRow key={s} id={`${idp}-status-${s}`} checked={f.status.includes(s)} onChange={() => set((x) => ({ ...x, status: toggle(x.status, s) }))}>
          {s}
        </CheckRow>
      ))}
    </fieldset>
  );
}

function LocationSection({ f, set, counts, idp }: { f: Filters; set: SetFilters; counts: Map<string, number>; idp: string }) {
  const { profile } = useProgress();
  const [showAll, setShowAll] = useState(false);
  const cities = [...ALL_CITIES].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b));
  const visible = showAll ? cities : cities.slice(0, 8);
  return (
    <fieldset>
      <legend className="sr-only">Location</legend>
      <FieldLabel>Location</FieldLabel>
      <CheckRow id={`${idp}-near`} checked={f.near} onChange={(v) => set((x) => ({ ...x, near: v }))}>
        <span>
          Within ~1 hour of {profile.homeTown || 'Southend'}
          <span className="block text-[13px] text-muted">{profile.nearbyCities.join(', ') || 'No cities set (change in Settings)'}</span>
        </span>
      </CheckRow>
      <div className="my-1 border-t border-line" />
      {visible.map((c) => (
        <CheckRow key={c} id={`${idp}-city-${c}`} checked={f.cities.includes(c)} onChange={() => set((x) => ({ ...x, cities: toggle(x.cities, c) }))}>
          <span>{c}</span>
          <span className="tnum text-sm text-muted">{counts.get(c) ?? 0}</span>
        </CheckRow>
      ))}
      {cities.length > 8 && (
        <Button variant="link" size="sm" onClick={() => setShowAll((v) => !v)} className="min-h-11">
          {showAll ? 'Show fewer' : `Show all ${cities.length} cities`}
        </Button>
      )}
    </fieldset>
  );
}

function PaySection({ f, set, idp }: { f: Filters; set: SetFilters; idp: string }) {
  return (
    <fieldset>
      <legend className="sr-only">Minimum year-1 pay</legend>
      <FieldLabel>Minimum year-1 pay</FieldLabel>
      <div className="tnum mb-1 font-display text-3xl font-extrabold">{f.minPay > PAY_MIN ? `${formatGbp(f.minPay, true)}+` : 'Any'}</div>
      <Slider
        min={PAY_MIN}
        max={PAY_MAX}
        step={PAY_STEP}
        value={[f.minPay]}
        thumbLabel="Minimum year-1 pay"
        aria-valuetext={formatGbp(f.minPay)}
        onValueChange={([v]) => set((x) => ({ ...x, minPay: v }))}
      />
      <div className="tnum flex justify-between text-[13px] text-muted">
        <span>£20k</span>
        <span>£35k</span>
      </div>
      <CheckRow id={`${idp}-unk`} checked={f.includeUnknownPay} onChange={(v) => set((x) => ({ ...x, includeUnknownPay: v }))}>
        Include firms with unknown pay
      </CheckRow>
    </fieldset>
  );
}

function WindowSection({ f, set }: { f: Filters; set: SetFilters }) {
  return (
    <fieldset>
      <legend className="sr-only">Deadline window</legend>
      <FieldLabel>Deadline</FieldLabel>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(WINDOW_LABELS) as DeadlineWindow[]).map((w) => (
          <Chip key={w} pressed={f.window === w} onClick={() => set((x) => ({ ...x, window: w }))}>
            {WINDOW_LABELS[w]}
          </Chip>
        ))}
      </div>
    </fieldset>
  );
}

function ListSection({ f, set }: { f: Filters; set: SetFilters }) {
  return (
    <fieldset>
      <legend className="sr-only">My lists</legend>
      <FieldLabel>My lists</FieldLabel>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(LIST_LABELS) as MyList[]).map((l) => (
          <Chip key={l} pressed={f.list === l} onClick={() => set((x) => ({ ...x, list: x.list === l ? null : l }))}>
            {LIST_LABELS[l]}
          </Chip>
        ))}
      </div>
    </fieldset>
  );
}

/* ------------------------------ Popover btn ------------------------------ */

function FilterPopover({ label, active, children, wide }: { label: string; active: boolean; children: ReactNode; wide?: boolean }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className={cn('h-11 rounded-full', active && 'border-ink bg-ink text-bg hover:bg-ink/90')}>
          {label}
          <ChevronDown aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className={cn('max-h-[70dvh] overflow-y-auto', wide ? 'w-80' : 'w-72')}>{children}</PopoverContent>
    </Popover>
  );
}

/* -------------------------------- The bar -------------------------------- */

export function SortSelect({ f, set }: { f: Filters; set: SetFilters }) {
  return (
    <Select value={f.sort} onValueChange={(v) => set((x) => ({ ...x, sort: v as SortKey }))}>
      <SelectTrigger className="w-auto min-w-[10.5rem]" aria-label="Sort by">
        <span className="text-muted">Sort:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
          <SelectItem key={k} value={k}>
            {SORT_LABELS[k]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function FilterBar({ filters: f, setFilters: set, counts, shown, showSort = true }: { filters: Filters; setFilters: SetFilters; counts: Map<string, number>; shown: number; showSort?: boolean }) {
  const [q, setQ] = useState(f.q);
  useEffect(() => setQ(f.q), [f.q]);
  useEffect(() => {
    if (q === f.q) return;
    const t = setTimeout(() => set((x) => ({ ...x, q })), 200);
    return () => clearTimeout(t);
  }, [q, f.q, set]);

  const active = activeFilterCount(f);
  const clear = () => {
    setQ('');
    set((x) => ({ ...DEFAULT_FILTERS, scheme: [...DEFAULT_FILTERS.scheme], sort: x.sort }));
  };
  const payActive = f.minPay > PAY_MIN || !f.includeUnknownPay;

  return (
    <div className="mb-5 flex flex-col gap-3" role="search" aria-label="Filter firms">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search firm, city, provider, notes" aria-label="Search firms" className="pl-9" />
        </div>
        {showSort && <SortSelect f={f} set={set} />}
        {/* Mobile: everything else in a bottom sheet */}
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="lg:hidden">
              <SlidersHorizontal aria-hidden />
              Filters{active ? ` (${active})` : ''}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" aria-describedby={undefined}>
            <div className="flex items-center justify-between border-b border-line px-4 py-2">
              <SheetTitle className="font-display text-2xl font-extrabold uppercase">Filters</SheetTitle>
              <SheetClose asChild>
                <Button variant="ghost" size="icon" aria-label="Close filters">
                  <X className="!size-5" aria-hidden />
                </Button>
              </SheetClose>
            </div>
            <div className="flex flex-col gap-6 overflow-y-auto px-4 py-4">
              <ListSection f={f} set={set} />
              <SchemeSection f={f} set={set} />
              <WindowSection f={f} set={set} />
              <StatusSection f={f} set={set} idp="m" />
              <PaySection f={f} set={set} idp="m" />
              <LocationSection f={f} set={set} counts={counts} idp="m" />
            </div>
            <div className="flex gap-2 border-t border-line p-4">
              <Button variant="outline" onClick={clear} className="flex-1">
                Clear all
              </Button>
              <SheetClose asChild>
                <Button variant="ink" className="flex-1">
                  Show {shown} firms
                </Button>
              </SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop: inline chips and popovers */}
      <div className="hidden flex-wrap items-center gap-2 lg:flex">
        {SCHEMES.map((s) => (
          <Chip key={s} pressed={f.scheme.includes(s)} onClick={() => set((x) => ({ ...x, scheme: toggle(x.scheme, s) }))}>
            <span title={schemeDescription(s)}>{schemeLabel(s)}</span>
          </Chip>
        ))}
        <span className="mx-1 h-6 w-px bg-line" aria-hidden />
        <FilterPopover label={f.status.length ? `Status (${f.status.length})` : '2027 status'} active={f.status.length > 0}>
          <StatusSection f={f} set={set} idp="d" />
        </FilterPopover>
        <FilterPopover label={f.cities.length || f.near ? `Location (${f.cities.length + (f.near ? 1 : 0)})` : 'Location'} active={f.cities.length > 0 || f.near} wide>
          <LocationSection f={f} set={set} counts={counts} idp="d" />
        </FilterPopover>
        <FilterPopover label={payActive ? `Pay ${f.minPay > PAY_MIN ? `${formatGbp(f.minPay, true)}+` : 'known'}` : 'Year-1 pay'} active={payActive}>
          <PaySection f={f} set={set} idp="d" />
        </FilterPopover>
        <span className="mx-1 h-6 w-px bg-line" aria-hidden />
        {(Object.keys(WINDOW_LABELS) as DeadlineWindow[]).filter((w) => w !== 'any').map((w) => (
          <Chip key={w} pressed={f.window === w} onClick={() => set((x) => ({ ...x, window: x.window === w ? 'any' : w }))}>
            {WINDOW_LABELS[w]}
          </Chip>
        ))}
        <span className="mx-1 h-6 w-px bg-line" aria-hidden />
        {(Object.keys(LIST_LABELS) as MyList[]).map((l) => (
          <Chip key={l} pressed={f.list === l} onClick={() => set((x) => ({ ...x, list: x.list === l ? null : l }))}>
            {LIST_LABELS[l]}
          </Chip>
        ))}
      </div>

      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <p className="tnum text-[15px]" aria-live="polite" data-testid="firm-count">
          <strong className="font-semibold">{shown}</strong> of {FIRMS.length} firms
        </p>
        {active > 0 && (
          <Button variant="ghost" size="sm" onClick={clear}>
            <X aria-hidden />
            Clear all filters
          </Button>
        )}
      </div>
    </div>
  );
}
