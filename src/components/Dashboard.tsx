'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FIRMS, STAGES } from '@/lib/firms';
import { agendaItems, KIND_LABEL, type AgendaKind } from '@/lib/agenda';
import { addDays, formatDay, isIsoDate } from '@/lib/dates';
import { progressState } from '@/lib/filters';
import { highestStage, isApplied, OFFER_INDEX } from '@/lib/stages';
import { deadlineSortKey, deriveStatus } from '@/lib/status';
import { useProgress, useToday } from '@/lib/store/provider';
import type { AppRecord } from '@/lib/store/types';
import { cn } from '@/lib/utils';
import { Countdown } from './Countdown';
import { DeadlineText } from './Deadline';
import { ExternalLink } from './ExternalLink';
import { EmptyState, Section, Skeleton } from './Section';
import { buttonVariants } from './ui/button';

export const KIND_STYLE: Record<AgendaKind, { dot: string; text: string }> = {
  deadline: { dot: 'bg-accent', text: 'text-accent-text' },
  opens: { dot: 'bg-success', text: 'text-success' },
  event: { dot: 'bg-info', text: 'text-info' },
  target: { dot: 'bg-ink', text: 'text-ink' },
};

function greeting(): string {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Europe/London' }).format(new Date()));
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function Stat({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href} className="group flex flex-col gap-1 rounded-lg border border-line p-4 hover:border-ink">
      <span className="display-xl tnum text-[48px] sm:text-[56px]">{value}</span>
      <span className="text-[15px] text-muted group-hover:text-ink">{label}</span>
    </Link>
  );
}

type Bucket = { key: string; label: string; count: number };

function pipeline(apps: AppRecord[]): Bucket[] {
  const buckets: Bucket[] = [{ key: 'short', label: 'Shortlisted', count: 0 }, ...STAGES.map((s, i) => ({ key: `s${i}`, label: s, count: 0 })), { key: 'outcome', label: 'Outcome', count: 0 }];
  for (const a of apps) {
    if (a.outcome) buckets[buckets.length - 1].count++;
    else {
      const h = highestStage(a.stages);
      if (h >= 0) buckets[h + 1].count++;
      else if (a.favourite) buckets[0].count++;
    }
  }
  return buckets;
}

export function Dashboard() {
  const state = useProgress();
  const today = useToday();
  const apps = useMemo(() => Object.values(state.applications), [state.applications]);

  const data = useMemo(() => {
    if (!today) return null;
    const favIds = new Set(apps.filter((a) => a.favourite).map((a) => a.firmId));
    const favFirms = FIRMS.filter((f) => favIds.has(f.id));
    const upcoming = (fs: typeof FIRMS) =>
      fs
        .filter((f) => isIsoDate(f.deadline) && f.deadline >= today && deriveStatus(f, today) !== 'No 2027 intake')
        .sort((a, b) => (a.deadline ?? '').localeCompare(b.deadline ?? ''));
    const favUpcoming = upcoming(favFirms);
    const countdownFromFavs = favUpcoming.length > 0;
    const countdown = (countdownFromFavs ? favUpcoming : upcoming(FIRMS.filter((f) => deriveStatus(f, today) === 'Open'))).slice(0, 6);

    const scope = favFirms.length ? favFirms : FIRMS.filter((f) => f.scheme === 'Yes' || f.scheme === 'Other');
    const week = agendaItems(scope, (id) => state.applications[id]?.myDeadline, today, addDays(today, 6));

    const nextActions = favFirms
      .filter((f) => !isApplied(state.applications[f.id]?.stages ?? []) && !state.applications[f.id]?.outcome && deriveStatus(f, today) !== 'Closed' && deriveStatus(f, today) !== 'No 2027 intake')
      .sort((a, b) => {
        const ka = deadlineSortKey(a, today);
        const kb = deadlineSortKey(b, today);
        return ka[0] - kb[0] || ka[1].localeCompare(kb[1]);
      })
      .slice(0, 8);

    return {
      favCount: favFirms.length,
      applied: apps.filter((a) => isApplied(a.stages)).length,
      inProgress: apps.filter((a) => progressState(a) === 'progress').length,
      offers: apps.filter((a) => a.stages[OFFER_INDEX] || a.outcome === 'Offer accepted' || a.outcome === 'Offer declined').length,
      countdown,
      countdownFromFavs,
      week,
      weekFromFavs: favFirms.length > 0,
      nextActions,
      pipe: pipeline(apps),
    };
  }, [today, apps, state.applications]);

  if (!today || !data || !state.hydrated) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <div>
          <p className="text-[15px] text-muted">&nbsp;</p>
          <h1 className="mt-1 text-[40px] font-extrabold uppercase leading-none tracking-tight sm:text-[56px]">Hello</h1>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-40" />
      </div>
    );
  }

  const name = state.profile.displayName.trim();
  const pipeTotal = data.pipe.reduce((s, b) => s + b.count, 0);

  return (
    <div className="flex flex-col gap-10">
      <div>
        <p className="tnum text-[15px] text-muted">{formatDay(today, { weekday: true, year: true })}</p>
        <h1 className="mt-1 text-[40px] font-extrabold uppercase leading-none tracking-tight sm:text-[56px]">
          {greeting()}
          {name ? `, ${name}` : ''}
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Favourites" value={data.favCount} href="/firms?list=fav" />
        <Stat label="Applied" value={data.applied} href="/firms?list=applied" />
        <Stat label="In progress" value={data.inProgress} href="/firms?list=progress" />
        <Stat label="Offers" value={data.offers} href="/board" />
      </div>

      <Section title="Next deadlines" id="next-deadlines" action={<span className="text-sm text-muted">{data.countdownFromFavs ? 'Your favourites' : 'Open schemes'}</span>}>
        {data.countdown.length === 0 ? (
          <EmptyState>No upcoming deadlines with a confirmed date.</EmptyState>
        ) : (
          <div className="relative -mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            <ul className="grid auto-cols-[minmax(170px,1fr)] grid-flow-col gap-3 sm:grid-flow-row sm:grid-cols-3 lg:grid-cols-6">
              {data.countdown.map((f) => (
                <li key={f.id}>
                  <Countdown firm={f} today={today} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <Section title="This week" id="this-week" action={<Link href="/calendar" className="text-sm underline underline-offset-4">Calendar</Link>}>
          {!data.weekFromFavs && <p className="-mt-2 mb-3 text-sm text-muted">Showing all solicitor schemes. Star firms to focus this on your shortlist.</p>}
          {data.week.length === 0 ? (
            <EmptyState>Nothing dated in the next 7 days.</EmptyState>
          ) : (
            <ul className="flex flex-col">
              {data.week.map((item, i) => (
                <li key={i} className="flex gap-3 border-t border-line py-2.5 first:border-t-0">
                  <div className="tnum w-[76px] shrink-0 text-sm text-muted">{item.date === today ? 'Today' : formatDay(item.date, { weekday: true, year: false })}</div>
                  <div className="min-w-0 flex-1">
                    <div className={cn('flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide', KIND_STYLE[item.kind].text)}>
                      <span className={cn('h-2 w-2 rounded-full', KIND_STYLE[item.kind].dot)} aria-hidden />
                      {KIND_LABEL[item.kind]}
                    </div>
                    {item.kind === 'event' && item.url ? (
                      <div>
                        <ExternalLink href={item.url}>{item.label}</ExternalLink>
                        <span className="text-sm text-muted"> · {item.firm.name}</span>
                      </div>
                    ) : (
                      <Link href={`/firms/${item.firm.id}`} scroll={false} className="hover:underline">
                        {item.label}
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Next actions" id="next-actions">
          {data.favCount === 0 ? (
            <EmptyState
              action={
                <Link href="/firms" className={buttonVariants({ variant: 'primary' })}>
                  Go to Firms
                </Link>
              }
            >
              No favourites yet. Star firms on the Firms page to build your shortlist.
            </EmptyState>
          ) : data.nextActions.length === 0 ? (
            <EmptyState>You&apos;ve applied to every open favourite. Nice work.</EmptyState>
          ) : (
            <ul className="flex flex-col">
              {data.nextActions.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line py-2.5 first:border-t-0">
                  <div className="min-w-[10rem] flex-1">
                    <Link href={`/firms/${f.id}`} scroll={false} className="font-semibold hover:underline">
                      {f.name}
                    </Link>
                    <div className="text-sm">
                      <DeadlineText deadline={f.deadline} today={today} compact />
                    </div>
                  </div>
                  <Link href={`/firms/${f.id}?tab=progress&focus=checklist`} scroll={false} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                    Start application
                    <ArrowRight aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title="Pipeline" id="pipeline" action={<Link href="/board" className="text-sm underline underline-offset-4">Open board</Link>}>
        {pipeTotal === 0 ? (
          <EmptyState>Your pipeline fills up as you star firms and tick stages.</EmptyState>
        ) : (
          <div>
            <div className="flex h-4 overflow-hidden rounded-full bg-soft" role="img" aria-label={data.pipe.filter((b) => b.count).map((b) => `${b.label}: ${b.count}`).join(', ')}>
              {data.pipe.map((b, i) =>
                b.count ? <span key={b.key} style={{ width: `${(b.count / pipeTotal) * 100}%`, opacity: 0.35 + (0.65 * i) / (data.pipe.length - 1) }} className="h-full border-r-2 border-bg bg-accent last:border-r-0" /> : null,
              )}
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-x-4 gap-y-2 sm:grid-cols-5 lg:grid-cols-9">
              {data.pipe.map((b) => (
                <div key={b.key}>
                  <dt className="text-[13px] leading-tight text-muted">{b.label}</dt>
                  <dd className={cn('display-xl tnum text-[28px]', b.count === 0 && 'text-muted')}>{b.count}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </Section>
    </div>
  );
}
