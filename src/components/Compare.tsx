'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { X } from 'lucide-react';
import { FIRMS, getFirm } from '@/lib/firms';
import type { Firm } from '@/lib/schema';
import { displayDateish } from '@/lib/dates';
import { maPeFit } from '@/lib/fit';
import { checkGrades } from '@/lib/grades';
import { deriveStatus } from '@/lib/status';
import { emptyRecord } from '@/lib/store/defaults';
import { useProgress, useToday } from '@/lib/store/provider';
import { cn, formatGbp } from '@/lib/utils';
import { DeadlineText } from './Deadline';
import { ExternalLink } from './ExternalLink';
import { SchemePill, StatusPill } from './Pills';
import { EmptyState, Skeleton } from './Section';
import { StageProgress } from './StageProgress';
import { buttonVariants } from './ui/button';
import { Checkbox } from './ui/checkbox';

const MAX = 4;
const unknown = <span className="text-muted">Unknown</span>;
const LIGHT_TEXT = { green: 'text-success', amber: 'text-warning-text', red: 'text-danger' } as const;
const LIGHT_WORD = { green: 'Green', amber: 'Amber', red: 'Red' } as const;

export function Compare() {
  const params = useSearchParams();
  const today = useToday();
  const state = useProgress();
  const [ids, setIdsState] = useState<string[]>(() =>
    (params.get('ids') ?? '')
      .split(',')
      .filter((id) => getFirm(id))
      .slice(0, MAX),
  );
  const setIds = (next: string[]) => {
    setIdsState(next);
    const p = new URLSearchParams(window.location.search);
    if (next.length) p.set('ids', next.join(','));
    else p.delete('ids');
    const qs = p.toString().replace(/%2C/g, ',');
    window.history.replaceState(window.history.state, '', `/compare${qs ? `?${qs}` : ''}`);
  };

  const favourites = useMemo(() => FIRMS.filter((f) => state.applications[f.id]?.favourite), [state.applications]);
  const firms = ids.map((id) => getFirm(id)).filter((f): f is Firm => Boolean(f));

  if (!today || !state.hydrated) {
    return (
      <Skeleton className="h-96" />
    );
  }

  const toggle = (id: string, on: boolean) => setIds(on ? [...ids, id].slice(0, MAX) : ids.filter((x) => x !== id));

  type Row = { label: string; render: (f: Firm) => React.ReactNode };
  const rows: Row[] = [
    { label: 'Scheme', render: (f) => <SchemePill scheme={f.scheme} /> },
    { label: '2027 status', render: (f) => <StatusPill status={deriveStatus(f, today)} /> },
    { label: 'Deadline', render: (f) => (f.deadline ? <DeadlineText deadline={f.deadline} today={today} /> : unknown) },
    { label: 'Opens', render: (f) => (f.opens ? displayDateish(f.opens) : unknown) },
    { label: 'Year-1 pay', render: (f) => f.salaryText ?? (f.salaryYear1Gbp ? formatGbp(f.salaryYear1Gbp) : unknown) },
    { label: 'Profit per equity partner', render: (f) => (f.pepGbp ? formatGbp(f.pepGbp, true) : unknown) },
    { label: 'Places', render: (f) => f.places ?? unknown },
    { label: 'Training provider', render: (f) => f.trainingProvider ?? unknown },
    { label: 'Offices', render: (f) => f.officesText ?? (f.cities.join(', ') || unknown) },
    {
      label: 'Requirements',
      render: (f) => {
        if (!f.prep?.requirements) return unknown;
        const c = checkGrades(f.prep.requirements, state.profile.predictedGrades);
        return (
          <div>
            <p>{f.prep.requirements}</p>
            {c && (
              <p className={cn('mt-1 text-sm font-semibold', LIGHT_TEXT[c.light])}>
                {LIGHT_WORD[c.light]}: {c.label}
              </p>
            )}
          </div>
        );
      },
    },
    {
      label: 'Process',
      render: (f) =>
        f.prep?.process.length ? (
          <div>
            <p className="font-semibold">
              {f.prep.process.length} step{f.prep.process.length === 1 ? '' : 's'}
            </p>
            <ol className="mt-1 list-decimal pl-5 text-sm">
              {f.prep.process.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          </div>
        ) : (
          unknown
        ),
    },
    { label: 'Tests', render: (f) => f.prep?.tests || unknown },
    {
      label: 'M&A / PE fit',
      render: (f) => {
        const fit = maPeFit(f);
        return fit.label === 'Unknown' ? (
          <span className="text-muted">Unknown (no research)</span>
        ) : (
          <div>
            <span className="font-semibold">{fit.label}</span>
            <span className="text-sm text-muted"> · {fit.matched.length ? fit.matched.join(', ') : 'no M&A, PE or corporate mentions'}</span>
          </div>
        );
      },
    },
    {
      label: 'My progress',
      render: (f) => {
        const r = state.applications[f.id] ?? emptyRecord(f.id);
        return <StageProgress stages={r.stages} outcome={r.outcome} />;
      },
    },
    { label: 'Priority', render: (f) => (state.applications[f.id]?.priority ? `${state.applications[f.id]?.priority}` : <span className="text-muted">Not set</span>) },
    { label: 'Apply', render: (f) => (f.applyUrl ? <ExternalLink href={f.applyUrl}>Application page</ExternalLink> : <span className="text-muted">No link</span>) },
  ];

  return (
    <div className="flex flex-col gap-8">

      {favourites.length === 0 ? (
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
        <fieldset className="section-rule">
          <legend className="sr-only">Firms to compare</legend>
          <p className="mb-2 text-sm text-muted">
            {ids.length} of {MAX} chosen
          </p>
          <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
            {favourites.map((f) => {
              const on = ids.includes(f.id);
              return (
                <li key={f.id} className="flex items-center border-t border-line">
                  <Checkbox id={`cmp-${f.id}`} checked={on} disabled={!on && ids.length >= MAX} onCheckedChange={(v) => toggle(f.id, v === true)} className="-ml-2.5" />
                  <label htmlFor={`cmp-${f.id}`} className="flex min-h-11 flex-1 cursor-pointer items-center">
                    {f.name}
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}

      {firms.length >= 2 ? (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[560px] table-fixed border-collapse text-[15px]">
            <caption className="sr-only">Side-by-side comparison</caption>
            <colgroup>
              <col className="w-[120px] sm:w-[170px]" />
              {firms.map((f) => (
                <col key={f.id} />
              ))}
            </colgroup>
            <thead className="border-b-3 border-ink">
              <tr>
                <td />
                {firms.map((f) => (
                  <th key={f.id} scope="col" className="px-3 pb-2 text-left align-bottom">
                    <div className="flex items-start gap-1">
                      <Link href={`/firms/${f.id}`} scroll={false} className="flex-1 font-display text-xl font-extrabold uppercase leading-tight hover:underline">
                        {f.name}
                      </Link>
                      <button type="button" onClick={() => toggle(f.id, false)} className="-mr-2 -mt-2 inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted hover:bg-soft" aria-label={`Remove ${f.name} from comparison`}>
                        <X className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-line align-top">
                  <th scope="row" className="sticky left-0 bg-bg py-3 pr-3 text-left text-sm font-semibold text-muted">
                    {row.label}
                  </th>
                  {firms.map((f) => (
                    <td key={f.id} className="px-3 py-3">
                      {row.render(f)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        favourites.length > 0 && <p className="rounded-lg bg-soft p-4">Choose {2 - firms.length} more firm{2 - firms.length === 1 ? '' : 's'} above to compare.</p>
      )}
    </div>
  );
}
