import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getFirm } from '@/lib/firms';
import { FirmDrawer } from '@/components/firm/FirmDrawer';

/** Intercepts /firms/<id> on in-app navigation and shows it as a drawer over the current page. */
export default async function FirmDrawerRoute({ params }: { params: Promise<{ id: string }> }) {
  const firm = getFirm((await params).id);
  if (!firm) notFound();
  return (
    <Suspense>
      <FirmDrawer firm={firm} />
    </Suspense>
  );
}
