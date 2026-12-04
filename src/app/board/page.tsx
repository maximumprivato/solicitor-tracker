import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Board } from '@/components/Board';
import { PageTitle, Skeleton } from '@/components/Section';

export const metadata: Metadata = { title: 'Board' };

export default function Page() {
  return (
    <>
      <PageTitle sub="Drag a firm between columns, or use its Move to menu. Moving clears any outcome; the Outcome column asks which.">Board</PageTitle>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Board />
      </Suspense>
    </>
  );
}
