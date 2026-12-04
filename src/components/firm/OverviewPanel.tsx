'use client';

import type { Firm } from '@/lib/schema';
import { displayDateish } from '@/lib/dates';
import { deriveStatus } from '@/lib/status';
import { formatGbp, safeUrl } from '@/lib/utils';
import { ArrowUpRight } from 'lucide-react';
import { DeadlineText } from '../Deadline';
import { ExternalLink } from '../ExternalLink';
import { SchemePill, StatusPill, schemeDescription } from '../Pills';
import { buttonVariants } from '../ui/button';

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line py-3">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}

const unknown = <span className="text-muted">Unknown</span>;

export function OverviewPanel({ firm, today }: { firm: Firm; today: string }) {
  const status = deriveStatus(firm, today);
  const apply = safeUrl(firm.applyUrl);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <SchemePill scheme={firm.scheme} />
        <StatusPill status={status} />
        <span className="text-sm text-muted">{schemeDescription(firm.scheme)}</span>
      </div>

      {apply && (
        <a href={apply} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'primary', size: 'lg', className: 'w-full sm:w-auto' })} data-testid="apply-button">
          Open application page
          <ArrowUpRight aria-hidden />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}

      <dl className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
        <Fact label="Deadline">{firm.deadline ? <DeadlineText deadline={firm.deadline} today={today} /> : unknown}</Fact>
        <Fact label="Applications open">{firm.opens ? displayDateish(firm.opens) : unknown}</Fact>
        <Fact label="Year-1 pay">
          {firm.salaryText ?? (firm.salaryYear1Gbp ? formatGbp(firm.salaryYear1Gbp) : unknown)}
        </Fact>
        <Fact label="Places per year">{firm.places ?? unknown}</Fact>
        <Fact label="Training provider">{firm.trainingProvider ?? unknown}</Fact>
        <Fact label="Offices">{firm.officesText ?? (firm.cities.length ? firm.cities.join(', ') : unknown)}</Fact>
        <Fact label="Profit per equity partner">{firm.pepGbp ? formatGbp(firm.pepGbp, true) : unknown}</Fact>
        <Fact label="Scheme">{firm.scheme}</Fact>
      </dl>

      {firm.notes && (
        <div className="rounded-lg bg-soft p-4">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Notes</div>
          <p>{firm.notes}</p>
        </div>
      )}

      {firm.prep && firm.prep.links.length > 0 && (
        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Useful links</div>
          <ul className="flex flex-col">
            {firm.prep.links.map((l) => (
              <li key={l.url} className="border-t border-line py-2.5">
                <ExternalLink href={l.url}>{l.label}</ExternalLink>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
