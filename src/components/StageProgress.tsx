import { STAGES } from '@/lib/firms';
import { stagesDone } from '@/lib/stages';
import { cn } from '@/lib/utils';

/** Seven small rounded segments plus "3/7" or the outcome. */
export function StageProgress({ stages, outcome, showLabel = true, className }: { stages: boolean[]; outcome: string | null; showLabel?: boolean; className?: string }) {
  const done = stagesDone(stages);
  const label = outcome ?? `${done}/7`;
  const highest = stages.lastIndexOf(true);
  return (
    <div className={cn('flex flex-wrap items-center gap-x-2 gap-y-0.5', className)}>
      <div className="flex gap-[3px]" role="img" aria-label={`Progress: ${done} of 7 stages${highest >= 0 ? `, latest ${STAGES[highest]}` : ''}${outcome ? `, outcome ${outcome}` : ''}`}>
        {stages.map((on, i) => (
          <span key={i} className={cn('h-2 w-3.5 rounded-full', on ? 'bg-accent' : 'bg-line')} />
        ))}
      </div>
      {showLabel && <span className={cn('tnum whitespace-nowrap text-[13px]', outcome ? 'font-semibold' : 'text-muted')}>{label}</span>}
    </div>
  );
}
