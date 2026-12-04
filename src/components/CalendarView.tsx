'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CalendarPlus, ChevronLeft, ChevronRight, Copy, Download } from 'lucide-react';
import { FIRMS } from '@/lib/firms';
import { agendaItems, KIND_LABEL, type AgendaItem, type AgendaKind } from '@/lib/agenda';
import { daysInMonth, formatDay, formatMonth, monthGrid, WEEKDAY_LABELS } from '@/lib/dates';
import { buildIcs, firmEvents } from '@/lib/ics';
import { useProgress } from '@/lib/store/provider';
import { cn } from '@/lib/utils';
import { useFilteredFirms, useFilters } from '@/hooks/useFilters';
import { KIND_STYLE } from './Dashboard';
import { ExternalLink } from './ExternalLink';
import { FilterBar } from './FilterBar';
import { Section, Skeleton } from './Section';
import { Button } from './ui/button';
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
    const p = new URLSearchParams(window.location.search);
    p.set('m', k);
    window.history.replaceState(window.history.state, '', `/calendar?${p.toString()}`);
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
          <h2 id="month-title" className="mr-auto font-display text-[32px] font-extrabold uppercase leading-none" aria-live="polite">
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

        <div className="mt-3 grid grid-cols-7 border-l border-t border-line" aria-hidden="true">
          {WEEKDAY_LABELS.map((d) => (
            <div key={d} className="border-b border-r border-line bg-soft px-1.5 py-1 text-xs font-semibold uppercase text-muted">
              {d}
            </div>
          ))}
          {grid.map((day) => {
            const inMonth = day.startsWith(mk);
            const list = byDay.get(day) ?? [];
            return (
              <div key={day} className={cn('min-h-14 border-b border-r border-line p-1 sm:min-h-24', !inMonth && 'bg-soft/60')}>
                <div className={cn('tnum mb-0.5 text-xs', inMonth ? 'text-ink' : 'text-muted', day === today && 'inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 font-semibold text-bg')}>
                  {Number(day.slice(8))}
                </div>
                {/* Phones: dots. Larger screens: short labels. */}
                <div className="flex flex-wrap gap-0.5 sm:hidden">
                  {list.slice(0, 6).map((it, i) => (
                    <span key={i} className={cn('h-1.5 w-1.5 rounded-full', KIND_STYLE[it.kind].dot)} />
                  ))}
                </div>
                <ul className="hidden flex-col gap-0.5 sm:flex">
                  {list.slice(0, 3).map((it, i) => (
                    <li key={i} className="flex items-center gap-1 truncate text-[12px] leading-tight">
                      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', KIND_STYLE[it.kind].dot)} />
                      <span className="truncate">{it.kind === 'event' ? it.label : it.firm.name}</span>
                    </li>
                  ))}
                  {list.length > 3 && <li className="text-[12px] text-muted">+{list.length - 3} more</li>}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <Section title={`${formatMonth(view.y, view.m)} list`} id="agenda">
        {monthItems.length === 0 ? (
          <p className="rounded-lg bg-soft p-4">Nothing dated between {formatDay(`${mk}-01`)} and {formatDay(lastDay)} for these filters.</p>
        ) : (
          <ul className="flex flex-col">
            {monthItems.map((it, i) => (
              <li key={i} className="flex gap-3 border-t border-line py-2.5 first:border-t-0">
                <div className={cn('tnum w-[84px] shrink-0 text-sm', it.date === today ? 'font-semibold' : 'text-muted')}>{it.date === today ? 'Today' : formatDay(it.date, { weekday: true, year: false })}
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
