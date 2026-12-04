'use client';

import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react';
import * as SheetPrimitive from '@radix-ui/react-dialog';
import { cn } from '@/lib/utils';

export const Sheet = SheetPrimitive.Root;
export const SheetTrigger = SheetPrimitive.Trigger;
export const SheetClose = SheetPrimitive.Close;
export const SheetTitle = SheetPrimitive.Title;
export const SheetDescription = SheetPrimitive.Description;

type Side = 'right' | 'bottom';

export const SheetContent = forwardRef<ElementRef<typeof SheetPrimitive.Content>, ComponentPropsWithoutRef<typeof SheetPrimitive.Content> & { side?: Side; overlayClassName?: string }>(
  ({ className, side = 'right', overlayClassName, children, ...props }, ref) => (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className={cn('fixed inset-0 z-40 bg-[#14110F]/40 data-[state=open]:animate-fade-in', overlayClassName)} />
      <SheetPrimitive.Content
        ref={ref}
        className={cn(
          'fixed z-50 flex flex-col bg-bg shadow-2xl outline-none',
          side === 'right' && 'inset-y-0 right-0 h-full w-full border-l border-line data-[state=open]:animate-sheet-in sm:max-w-[640px]',
          side === 'bottom' && 'inset-x-0 bottom-0 max-h-[85dvh] rounded-t-xl border-t border-line data-[state=open]:animate-sheet-up',
          className,
        )}
        {...props}
      >
        {children}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  ),
);
SheetContent.displayName = 'SheetContent';
