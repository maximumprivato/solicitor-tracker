import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Compare } from '@/components/Compare';
import { PageTitle, Skeleton } from '@/components/Section';

export const metadata: Metadata = { title: 'Compare' };

export default function Page() {
  return (
    <>
      <PageTitle sub="Pick 2 to 4 of your favourites to see them side by side.">Compare</PageTitle>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Compare />
      </Suspense>
    </>
  );
}
