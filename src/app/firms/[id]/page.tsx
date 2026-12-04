import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { FIRMS, getFirm } from '@/lib/firms';
import { FirmDetail } from '@/components/firm/FirmDetail';

export function generateStaticParams() {
  return FIRMS.map((f) => ({ id: f.id }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const firm = getFirm((await params).id);
  return { title: firm?.name ?? 'Firm' };
}

export default async function FirmPage({ params }: Props) {
  const firm = getFirm((await params).id);
  if (!firm) notFound();
  return (
    <div className="mx-auto max-w-[760px]">
      <Link href="/firms" className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-[15px] text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All firms
      </Link>
      <Suspense>
        <FirmDetail firm={firm} />
      </Suspense>
    </div>
  );
}
