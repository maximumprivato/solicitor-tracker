import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="section-rule max-w-lg">
      <h1 className="text-[40px] font-extrabold uppercase leading-none">Not found</h1>
      <p className="mt-3">That page or firm doesn&apos;t exist.</p>
      <Link href="/firms" className="mt-4 inline-flex min-h-11 items-center underline underline-offset-4">
        Back to all firms
      </Link>
    </div>
  );
}
