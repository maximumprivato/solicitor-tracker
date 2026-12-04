'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Maximize2, X } from 'lucide-react';
import type { Firm } from '@/lib/schema';
import { Button, buttonVariants } from '../ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '../ui/sheet';
import { FirmDetail } from './FirmDetail';

/**
 * Side sheet shown over the current page when a firm is opened from a list
 * (an intercepted route). Closing goes back in history, so the list keeps its
 * filters and scroll position. On phones the sheet is full width.
 */
export function FirmDrawer({ firm }: { firm: Firm }) {
  const router = useRouter();
  const [open, setOpen] = useState(true);

  // A new firm opened while the drawer is up re-opens it.
  useEffect(() => setOpen(true), [firm.id]);

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setOpen(false);
          router.back();
        }
      }}
    >
      <SheetContent side="right" aria-describedby={undefined} data-testid="firm-drawer">
        <SheetTitle className="sr-only">{firm.name}</SheetTitle>
        <SheetDescription className="sr-only">Details, your progress and application prep for {firm.name}</SheetDescription>
        <div className="flex items-center justify-end gap-1 border-b border-line px-3 py-1">
          {/* A plain link (full load) so the route isn't intercepted into the drawer again. */}
          <a href={`/firms/${firm.id}`} className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            <Maximize2 aria-hidden />
            Full page
          </a>
          <Button variant="ghost" size="icon" aria-label="Close" onClick={() => {
            setOpen(false);
            router.back();
          }}>
            <X aria-hidden />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-10 pt-5 sm:px-7">
          <FirmDetail firm={firm} titleAs="h2" />
        </div>
      </SheetContent>
    </Sheet>
  );
}
