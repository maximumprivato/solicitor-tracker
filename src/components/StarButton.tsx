'use client';

import { m, useReducedMotion } from 'framer-motion';
import { Star } from 'lucide-react';
import { useApp, useStore, useToday } from '@/lib/store/provider';
import { getFirm } from '@/lib/firms';
import { suggestedChecklist } from '@/lib/checklist-seed';
import { todayLondon } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { toast } from './ui/sonner';

/** Outline when off, filled vermilion when on. One of the app's two motions: a small pop on fill. */
export function StarButton({ firmId, firmName, className }: { firmId: string; firmName: string; className?: string }) {
  const store = useStore();
  const { favourite } = useApp(firmId);
  const today = useToday();
  const reduce = useReducedMotion();

  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const firm = getFirm(firmId);
    const nowOn = store.toggleFavourite(firmId, () => (firm ? suggestedChecklist(firm, today ?? todayLondon()) : []));
    toast(nowOn ? `Starred ${firmName}` : `Removed ${firmName} from favourites`, { duration: 2000 });
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={favourite}
      aria-label={favourite ? `Remove ${firmName} from favourites` : `Add ${firmName} to favourites`}
      data-testid={`star-${firmId}`}
      className={cn('inline-flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-soft', className)}
    >
      <m.span key={favourite ? 'on' : 'off'} initial={reduce || !favourite ? false : { scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }} className="inline-flex">
        <Star className={cn('size-[22px]', favourite ? 'fill-accent text-accent' : 'text-muted')} strokeWidth={favourite ? 1.5 : 2} aria-hidden />
      </m.span>
    </button>
  );
}
