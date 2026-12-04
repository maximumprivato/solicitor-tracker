'use client';

import { memo } from 'react';
import Link from 'next/link';
import type { Firm } from '@/lib/schema';
import { deriveStatus } from '@/lib/status';
import type { AppRecord } from '@/lib/store/types';
import { AppliedCheckbox } from './AppliedCheckbox';
import { DeadlineText } from './Deadline';
import { PrepBadge, StatusPill } from './Pills';
import { StageProgress } from './StageProgress';
import { StarButton } from './StarButton';

/** Phone layout: star left, tick right; name + status, then deadline + city, progress at the bottom. */
export const FirmCard = memo(function FirmCard({ firm, record, today }: { firm: Firm; record: AppRecord; today: string }) {
  const status = deriveStatus(firm, today);
  return (
    <li className="relative flex items-start gap-1 border-b border-line py-3" data-testid={`card-${firm.id}`}>
      <StarButton firmId={firm.id} firmName={firm.name} className="relative z-10 -ml-2 mt-[-6px]" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {/* The stretched link makes the whole card open the firm. */}
          <Link href={`/firms/${firm.id}`} scroll={false} className="font-semibold leading-snug after:absolute after:inset-0 after:content-['']">
            {firm.name}
          </Link>
          {firm.prep && <PrepBadge />}
          <StatusPill status={status} />
        </div>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 text-[15px]">
          <DeadlineText deadline={firm.deadline} today={today} compact />
          <span className="text-muted">
            {firm.cities.length ? firm.cities.slice(0, 2).join(', ') + (firm.cities.length > 2 ? ` +${firm.cities.length - 2}` : '') : 'Location unknown'}
          </span>
        </div>
        <StageProgress stages={record.stages} outcome={record.outcome} className="mt-2" />
      </div>
      <div className="relative z-10 -mr-2 mt-[-6px]">
        <AppliedCheckbox firmId={firm.id} firmName={firm.name} />
      </div>
    </li>
  );
});
