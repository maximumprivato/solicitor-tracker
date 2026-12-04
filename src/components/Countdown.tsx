import Link from 'next/link';
import type { Firm } from '@/lib/schema';
import { formatDay } from '@/lib/dates';
import { daysLeft } from '@/lib/status';
import { cn } from '@/lib/utils';

/** Big vermilion day count with a small grey unit. */
export function Countdown({ firm, today, className }: { firm: Firm; today: string; className?: string }) {
  const days = daysLeft(firm.deadline, today) ?? 0;
  const urgent = days <= 14;
  return (
    <Link
      href={`/firms/${firm.id}`}
      scroll={false}
      className={cn('group flex min-h-[148px] flex-col justify-between gap-3 rounded-lg border border-line p-4 transition-colors hover:border-ink', className)}
    >
      <div className="flex items-baseline gap-1.5">
        <span className={cn('display-xl tnum text-[52px] sm:text-[56px]', urgent ? 'text-accent' : 'text-ink')}>{days === 0 ? '0' : days}</span>
        <span className="text-sm text-muted">{days === 0 ? 'closes today' : days === 1 ? 'day' : 'days'}</span>
      </div>
      <div>
        <div className="font-semibold leading-snug group-hover:underline">{firm.name}</div>
        <div className="tnum text-sm text-muted">
          {firm.deadline ? formatDay(firm.deadline, { weekday: true }) : ''}
          {firm.cities[0] ? ` · ${firm.cities[0]}${firm.cities.length > 1 ? ` +${firm.cities.length - 1}` : ''}` : ''}
        </div>
      </div>
    </Link>
  );
}
