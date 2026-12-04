import { displayDateish, isIsoDate } from '@/lib/dates';
import { deadlineLabel, daysLeft } from '@/lib/status';
import { cn } from '@/lib/utils';

/** Deadline date plus "Today" / "Closes in N days" (urgent) / "N days left". */
export function DeadlineText({ deadline, today, compact = false }: { deadline: string | null; today: string; compact?: boolean }) {
  const lbl = deadlineLabel(daysLeft(deadline, today));
  return (
    <div className={cn('flex flex-col leading-tight', compact && 'flex-row flex-wrap items-baseline gap-x-2')}>
      <span className="tnum whitespace-nowrap">{deadline ? displayDateish(deadline).replace(/ \(day not set\)$/, '') : <span className="text-muted">Unknown</span>}</span>
      {lbl && !lbl.past && (
        <span className={cn('tnum whitespace-nowrap text-[13px]', lbl.urgent ? 'font-semibold text-accent-text' : 'text-muted')}>
          {lbl.urgent && <span aria-hidden>● </span>}
          {lbl.text}
        </span>
      )}
      {deadline && !isIsoDate(deadline) && <span className="text-[13px] text-muted">approx.</span>}
    </div>
  );
}
