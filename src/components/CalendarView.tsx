'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowUpRight, CalendarPlus, ChevronLeft, ChevronRight, Copy, Download, X } from 'lucide-react';
import { FIRMS } from '@/lib/firms';
import { agendaItems, KIND_LABEL, type AgendaItem, type AgendaKind } from '@/lib/agenda';
import { daysInMonth, formatDay, formatMonth, monthGrid, WEEKDAY_LABELS } from '@/lib/dates';
import { buildIcs, firmEvents } from '@/lib/ics';
import { useProgress } from '@/lib/store/provider';
import { cn, safeUrl } from '@/lib/utils';
import { daysBetween } from '@/lib/dates';
import { useFilteredFirms, useFilters } from '@/hooks/useFilters';
import { KIND_STYLE } from './Dashboard';
import { ExternalLink } from './ExternalLink';
import { FilterBar } from './FilterBar';
import { Section, Skeleton } from './Section';
import { Button, buttonVariants } from './ui/button';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from './ui/popover';
import { toast } from './ui/sonner';

const KINDS: AgendaKind[] = ['deadline', 'opens', 'event', 'target'];

function parseMonth(v: string | null, today: string): { y: number; m: number } {
  const match = v && /^(\d{4})-(\d{2})$/.exec(v);
  if (match) {
    const m = Number(match[2]);
    if (m >= 1 && m <= 12) return { y: Number(match[1]), m };
  }
  return { y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) };
}

function shift({ y, m }: { y: number; m: number }, by: number) {
  const n = y * 12 + (m - 1) + by;
  return { y: Math.floor(n / 12), m: (n % 12) + 1 };
}
const key = ({ y, m }: { y: number; m: number }) => `${y}-${String(m).padStart(2, '0')}`;

function relativeDay(date: string, today: string): string {
  const n = daysBetween(today, date);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  return n > 0 ? `In ${n} days` : `${-n} days ago`;
}

/** What a calendar item is, when, and where to go next. Used in the pop-up and the day list. */
function ItemDetails({ it, today, inPopover = false }: { it: AgendaItem; today: string; inPopover?: boolean }) {
  const external = it.kind === 'event' ? safeUrl(it.url) : safeUrl(it.firm.applyUrl);
  const externalLabel = it.kind === 'event' ? 'Event page' : 'Application page';
  const tab = it.kind === 'event' ? 'prep' : it.kind === 'target' ? 'progress' : 'overview';
  return (
    <div className="flex flex-col gap-2">
      <div className={cn('flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide', KIND_STYLE[it.kind].text)}>
        <span className={cn('h-2 w-2 rounded-full', KIND_STYLE[it.kind].dot)} aria-hidden />
        {KIND_LABEL[it.kind]}
      </div>
      <div>
        <p className="font-semibold leading-snug">{it.label}</p>
        {it.kind === 'event' && <p className="text-sm text-muted">{it.firm.name}</p>}
        <p className="tnum mt-0.5 text-sm text-muted">
          {formatDay(it.date, { weekday: true })} · {relativeDay(it.date, today)}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <CloseWrapper inPopover={inPopover}>
          <Link href={`/firms/${it.firm.id}${tab === 'overview' ? '' : `?tab=${tab}`}`} scroll={false} className={buttonVariants({ variant: 'ink', size: 'sm' })}>
            Open {it.firm.name.length > 22 ? 'firm' : it.firm.name}
          </Link>
        </CloseWrapper>
        {external && (
          <a href={external} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            {externalLabel}
            <ArrowUpRight aria-hidden />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </div>
    </div>
  );
}

/** Inside a pop-up, following the link also closes it; elsewhere it's a plain link. */
function CloseWrapper({ inPopover, children }: { inPopover: boolean; children: React.ReactElement }) {
  return inPopover ? <PopoverClose asChild>{children}</PopoverClose> : children;
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Key">
      {KINDS.map((k) => (
        <li key={k} className="flex items-center gap-1.5">
          <span className={cn('h-2.5 w-2.5 rounded-full', KIND_STYLE[k].dot)} aria-hidden />
          {KIND_LABEL[k]}
        </li>
      ))}
    </ul>
  );
}

function IcsTools() {
  const state = useProgress();
  const favs = useMemo(() => FIRMS.filter((f) => state.applications[f.id]?.favourite), [state.applications]);

  const download = () => {
    const targets = Object.fromEntries(favs.map((f) => [f.id, state.applications[f.id]?.myDeadline]));
    const ics = buildIcs(firmEvents(favs, targets), 'My apprenticeship deadlines');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'apprenticeship-deadlines.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const feed = state.mode === 'account' && state.profile.icsToken ? `${window.location.origin}/api/ics/${state.profile.icsToken}` : null;

  return (
    <Section title="Add to your calendar" id="ics">
      <div className="flex flex-col gap-4">
        <div>
          <Button variant="ink" onClick={download} disabled={favs.length === 0}>
            <Download aria-hidden />
            Download .ics of {favs.length} favourite{favs.length === 1 ? '' : 's'}
          </Button>
          <p className="mt-1 text-[13px] text-muted">{favs.length ? 'A one-off copy: import it into Google, Apple or Outlook Calendar.' : 'Star firms first; the file covers your favourites.'}</p>
        </div>
        {feed ? (
          <div>
            <p className="mb-1 text-sm font-medium">Live calendar subscription</p>
            <div className="flex flex-wrap gap-2">
              <code className="min-w-0 flex-1 truncate rounded-md bg-soft px-3 py-2.5 text-[13px]" title={feed}>
                {feed}
              </code>
              <Button
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(feed).then(() => toast.success('Link copied'), () => toast.error('Could not copy'));
                }}
              >
                <Copy aria-hidden />
                Copy
              </Button>
              <a href={feed.replace(/^https?:/, 'webcal:')} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line px-4 text-[15px] hover:bg-soft">
                <CalendarPlus className="h-4 w-4" aria-hidden />
                Subscribe
              </a>
            </div>
            <p className="mt-1 text-[13px] text-muted">Updates automatically as you star firms. Keep this link private; you can replace it in Settings.</p>
          </div>
        ) : (
          <p className="text-[13px] text-muted">Sign in to get a live subscription link that updates by itself.</p>
        )}
      </div>
    </Section>
  );
}

export function CalendarView() {
  const [filters, setFilters] = useFilters('/calendar');
  const { firms, counts, ctx } = useFilteredFirms(filters);
  const state = useProgress();
  const params = useSearchParams();
  const today = ctx?.today ?? null;
  const [month, setMonthState] = useState<string | null>(params.get('m'));

  const setMonth = (v: { y: number; m: number }) => {
    const k = key(v);
    setMonthState(k);
    setSelectedDay(null);
    const p = new URLSearchParams(window.location.search);
    p.set('m', k);
    window.history.replaceState(window.history.state, '', `/calendar?${p.toString()}`);
  };

  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const dayPanel = useRef<HTMLDivElement>(null);
  const pickDay = (day: string) => {
    if (today && key(parseMonth(day.slice(0, 7), today)) !== key(parseMonth(month, today))) {
      // A greyed day from the next or previous month: go to that month, then select it.
      setMonth(parseMonth(day.slice(0, 7), today));
      setSelectedDay(day);
    } else {
      setSelectedDay((d) => (d === day ? null : day));
    }
    // On phones the list appears below the grid: bring it into view.
    requestAnimationFrame(() => dayPanel.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };

  const view = today ? parseMonth(month, today) : null;
  const items = useMemo(() => {
    if (!view) return [];
    const from = monthGrid(view.y, view.m)[0];
    const to = monthGrid(view.y, view.m)[41];
    return agendaItems(firms, (id) => state.applications[id]?.myDeadline, from, to);
  }, [firms, state.applications, view?.y, view?.m]); // eslint-disable-line react-hooks/exhaustive-deps

  const byDay = useMemo(() => {
    const m = new Map<string, AgendaItem[]>();
    for (const it of items) m.set(it.date, [...(m.get(it.date) ?? []), it]);
    return m;
  }, [items]);

  if (!today || !view || !state.hydrated) {
    return (
      <Skeleton className="h-[480px]" />
    );
  }

  const grid = monthGrid(view.y, view.m);
  const mk = key(view);
  const monthItems = items.filter((i) => i.date.startsWith(mk));
  const lastDay = `${mk}-${String(daysInMonth(view.y, view.m)).padStart(2, '0')}`;

  return (
    <div className="flex flex-col gap-8">
      <FilterBar filters={filters} setFilters={setFilters} counts={counts} shown={firms.length} />

      <section aria-labelledby="month-title">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 id="month-title" className="mr-auto font-display text-[26px] font-extrabold uppercase leading-none sm:text-[32px]" aria-live="polite">
            {formatMonth(view.y, view.m)}
          </h2>
          <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => setMonth(shift(view, -1))}>
            <ChevronLeft aria-hidden />
          </Button>
          <Button variant="outline" onClick={() => setMonth(parseMonth(null, today))}>
            Today
          </Button>
          <Button variant="outline" size="icon" aria-label="Next month" onClick={() => setMonth(shift(view, 1))}>
            <ChevronRight aria-hidden />
          </Button>
        </div>
        <Legend />

        <p className="mt-2 text-[13px] text-muted">
          <span className="sm:hidden">Tap a day to see what&apos;s on.</span>
          <span className="hidden sm:inline">Click an item for details, or a date to list that day.</span>
        </p>

        <div className="mt-2 grid grid-cols-7 border-l border-t border-line">
          {WEEKDAY_LABELS.map((d) => (
            <div key={d} aria-hidden className="border-b border-r border-line bg-soft px-1.5 py-1 text-xs font-semibold uppercase text-muted">
              {d}
            </div>
          ))}
          {grid.map((day) => {
            const inMonth = day.startsWith(mk);
            const list = byDay.get(day) ?? [];
            const label = `${formatDay(day, { weekday: true, year: false })}${day === today ? ', today' : ''}: ${list.length ? `${list.length} item${list.length === 1 ? '' : 's'}` : 'nothing on'}`;
            const selected = day === selectedDay;
            return (
              <div
                key={day}
                className={cn('relative min-h-14 border-b border-r border-line p-1 sm:min-h-24', !inMonth && 'bg-soft/60', selected && 'bg-accent-tint ring-2 ring-inset ring-ink')}
              >
                {/* Phones: the whole cell is one button that lists the day below. */}
                <button type="button" onClick={() => pickDay(day)} aria-label={label} aria-pressed={selected} className="absolute inset-0 sm:hidden" />
                {(() => {
                  const num = cn('tnum mb-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs', inMonth ? 'text-ink' : 'text-muted', day === today && 'bg-ink font-semibold text-bg');
                  return (
                    <>
                      <span aria-hidden className={cn(num, 'pointer-events-none sm:hidden')}>
                        {Number(day.slice(8))}
                      </span>
                      <button type="button" onClick={() => pickDay(day)} aria-label={label} aria-pressed={selected} className={cn(num, 'hidden sm:inline-flex', day !== today && 'hover:bg-soft')}>
                        {Number(day.slice(8))}
                      </button>
                    </>
                  );
                })()}
                <div className="pointer-events-none flex flex-wrap gap-0.5 sm:hidden" aria-hidden>
                  {list.slice(0, 6).map((it, i) => (
                    <span key={i} className={cn('h-1.5 w-1.5 rounded-full', KIND_STYLE[it.kind].dot)} />
                  ))}
                </div>
                <ul className="hidden flex-col gap-0.5 sm:flex">
                  {list.slice(0, 3).map((it, i) => (
                    <li key={i}>
                      <Popover>
                        <PopoverTrigger
                          className="flex w-full items-center gap-1 rounded px-0.5 text-left text-[12px] leading-tight hover:bg-soft data-[state=open]:bg-soft"
                          aria-label={`${KIND_LABEL[it.kind]}: ${it.label}, ${formatDay(it.date, { weekday: true })}`}
                        >
                          <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', KIND_STYLE[it.kind].dot)} />
                          <span className="truncate">{it.kind === 'event' ? it.label : it.firm.name}</span>
                        </PopoverTrigger>
                        <PopoverContent className="w-80">
                          <ItemDetails it={it} today={today} inPopover />
                        </PopoverContent>
                      </Popover>
                    </li>
                  ))}
                  {list.length > 3 && (
                    <li>
                      <button type="button" onClick={() => pickDay(day)} className="rounded px-0.5 text-[12px] text-muted underline-offset-2 hover:underline">
                        +{list.length - 3} more
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            );
          })}
        </div>

        {selectedDay && (
          <div ref={dayPanel} className="mt-4 scroll-mt-20 rounded-lg border border-line p-4" aria-live="polite">
            <div className="mb-1 flex items-center justify-between gap-2">
              <h3 className="font-display text-2xl font-extrabold uppercase leading-none">
                {selectedDay === today ? 'Today · ' : ''}
                {formatDay(selectedDay, { weekday: true })}
              </h3>
              <Button variant="ghost" size="icon" aria-label="Close day" onClick={() => setSelectedDay(null)}>
                <X aria-hidden />
              </Button>
            </div>
            {(byDay.get(selectedDay) ?? []).length === 0 ? (
              <p className="text-muted">Nothing on this day for these filters.</p>
            ) : (
              <ul className="flex flex-col">
                {(byDay.get(selectedDay) ?? []).map((it, i) => (
                  <li key={i} className="border-t border-line py-3 first:border-t-0">
                    <ItemDetails it={it} today={today} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <Section title={`${formatMonth(view.y, view.m)} list`} id="agenda">
        {monthItems.length === 0 ? (
          <p className="rounded-lg bg-soft p-4">Nothing dated between {formatDay(`${mk}-01`)} and {formatDay(lastDay)} for these filters.</p>
        ) : (
          <ul className="flex flex-col">
            {monthItems.map((it, i) => (
              <li key={i} className="flex gap-3 border-t border-line py-2.5 first:border-t-0">
                <div className={cn('tnum w-[84px] shrink-0 text-sm', it.date === today ? 'font-semibold' : 'text-muted')}>
                  {it.date === today ? 'Today' : formatDay(it.date, { weekday: true, year: false })}
                  {it.date < today && <div className="text-[13px]">Past</div>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className={cn('flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide', KIND_STYLE[it.kind].text)}>
                    <span className={cn('h-2 w-2 rounded-full', KIND_STYLE[it.kind].dot)} aria-hidden />
                    {KIND_LABEL[it.kind]}
                  </div>
                  {it.kind === 'event' && it.url ? (
                    <div>
                      <ExternalLink href={it.url}>{it.label}</ExternalLink>
                      <span className="text-sm text-muted"> · {it.firm.name}</span>
                    </div>
                  ) : (
                    <Link href={`/firms/${it.firm.id}`} scroll={false} className="hover:underline">
                      {it.label}
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <IcsTools />
    </div>
  );
}
