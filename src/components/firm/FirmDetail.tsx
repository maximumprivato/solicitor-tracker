'use client';

import { useEffect, useState } from 'react';
import type { Firm } from '@/lib/schema';
import { useToday } from '@/lib/store/provider';
import { PrepBadge } from '../Pills';
import { Skeleton } from '../Section';
import { StarButton } from '../StarButton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { OverviewPanel } from './OverviewPanel';
import { PrepPanel } from './PrepPanel';
import { ProgressPanel } from './ProgressPanel';

export type FirmTab = 'overview' | 'progress' | 'prep';
const TABS: FirmTab[] = ['overview', 'progress', 'prep'];

export function parseTab(v: string | null): FirmTab {
  return TABS.includes(v as FirmTab) ? (v as FirmTab) : 'overview';
}

/** Tabs are kept in ?tab= so a link can open a firm straight on "My progress". */
export function FirmDetail({ firm, titleAs: Title = 'h1', headerExtra }: { firm: Firm; titleAs?: 'h1' | 'h2'; headerExtra?: React.ReactNode }) {
  // The tab lives in ?tab=. It's read after mount (not via useSearchParams) so the
  // page can be pre-rendered on the server; tab content waits for the client anyway.
  const [tab, setTabState] = useState<FirmTab>('overview');
  const [focus, setFocus] = useState<string | null>(null);
  useEffect(() => {
    const read = () => {
      const p = new URLSearchParams(window.location.search);
      setTabState(parseTab(p.get('tab')));
      setFocus(p.get('focus'));
    };
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, [firm.id]);
  const today = useToday();

  const setTab = (t: string) => {
    setTabState(parseTab(t));
    const p = new URLSearchParams(window.location.search);
    if (t === 'overview') p.delete('tab');
    else p.set('tab', t);
    p.delete('focus');
    const qs = p.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  };

  return (
    <div>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Title className="font-display text-[34px] font-extrabold uppercase leading-[0.95] tracking-tight sm:text-[44px]">{firm.name}</Title>
          {firm.prep && (
            <div className="mt-2">
              <PrepBadge />
            </div>
          )}
        </div>
        <StarButton firmId={firm.id} firmName={firm.name} className="-mr-2" />
        {headerExtra}
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-4">
        <TabsList aria-label="Firm sections">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="progress" data-testid="tab-progress">My progress</TabsTrigger>
          <TabsTrigger value="prep" aria-label="Application prep" disabled={!firm.prep} title={firm.prep ? undefined : 'No research for this firm yet'}>
            <span className="sm:hidden">Prep</span>
            <span className="hidden sm:inline">Application prep</span>
          </TabsTrigger>
        </TabsList>
        {!today ? (
          <div className="flex flex-col gap-3 pt-5">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-40" />
          </div>
        ) : (
          <>
            <TabsContent value="overview">
              <OverviewPanel firm={firm} today={today} />
            </TabsContent>
            <TabsContent value="progress">
              <ProgressPanel firm={firm} today={today} focus={focus} />
            </TabsContent>
            <TabsContent value="prep">
              <PrepPanel firm={firm} today={today} />
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
}
