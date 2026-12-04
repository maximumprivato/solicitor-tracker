'use client';

import Link from 'next/link';
import { Check, CloudOff, HardDrive, Loader2, TriangleAlert } from 'lucide-react';
import { useProgress } from '@/lib/store/provider';
import { cn } from '@/lib/utils';

/** "Saved" / "Saving…" / "Offline: will sync", announced politely to screen readers. */
export function SaveStatus({ className }: { className?: string }) {
  const { saveStatus, mode, hydrated, syncError } = useProgress();
  if (!hydrated) return <span className={className} />;
  let icon = <Check className="h-4 w-4" aria-hidden />;
  let text = 'Saved';
  let tone = 'text-muted';
  if (saveStatus === 'saving') {
    icon = <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />;
    text = 'Saving…';
  } else if (saveStatus === 'offline') {
    icon = <CloudOff className="h-4 w-4" aria-hidden />;
    text = 'Offline: will sync';
    tone = 'text-warning-text';
  } else if (saveStatus === 'error') {
    icon = <TriangleAlert className="h-4 w-4" aria-hidden />;
    text = 'Not synced yet: see why';
    tone = 'text-danger';
  } else if (mode === 'guest') {
    icon = <HardDrive className="h-4 w-4" aria-hidden />;
    text = 'Saved on this device';
  }
  const short = mode === 'guest' && saveStatus !== 'offline' && saveStatus !== 'error' && saveStatus !== 'saving';
  if (saveStatus === 'error') {
    return (
      <Link href="/settings#account" title={syncError ?? undefined} role="status" aria-live="polite" className={cn('inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-[13px] underline underline-offset-2', tone, className)} data-testid="save-status">
        {icon}
        {text}
      </Link>
    );
  }
  return (
    <span role="status" aria-live="polite" className={cn('inline-flex items-center gap-1.5 whitespace-nowrap text-[13px]', tone, className)} data-testid="save-status">
      {icon}
      {short ? (
        <>
          <span className="sm:hidden">Saved locally</span>
          <span className="hidden sm:inline">{text}</span>
        </>
      ) : (
        text
      )}
    </span>
  );
}
