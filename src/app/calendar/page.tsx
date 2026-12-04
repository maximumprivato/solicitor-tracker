import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CalendarView } from '@/components/CalendarView';
import { PageTitle, Skeleton } from '@/components/Section';

export const metadata: Metadata = { title: 'Calendar' };

export default function Page() {
  return (
    <>
      <PageTitle sub="Openings, deadlines, events and your own target dates. Only exact dates can be placed on the calendar.">Calendar</PageTitle>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <CalendarView />
      </Suspense>
    </>
  );
}
