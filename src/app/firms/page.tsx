import { Suspense } from 'react';
import type { Metadata } from 'next';
import { FirmsView } from '@/components/FirmsView';
import { PageTitle, Skeleton } from '@/components/Section';

export const metadata: Metadata = { title: 'Firms' };

export default function Page() {
  return (
    <>
      <PageTitle sub="Every firm in the research, with your progress. Filters are saved in the address, so you can bookmark a view.">Firms</PageTitle>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <FirmsView />
      </Suspense>
    </>
  );
}
