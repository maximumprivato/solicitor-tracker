'use client';

import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react';
import * as AlertPrimitive from '@radix-ui/react-alert-dialog';
import { cn } from '@/lib/utils';
import { buttonVariants } from './button';

export const AlertDialog = AlertPrimitive.Root;
export const AlertDialogTrigger = AlertPrimitive.Trigger;

export const AlertDialogContent = forwardRef<ElementRef<typeof AlertPrimitive.Content>, ComponentPropsWithoutRef<typeof AlertPrimitive.Content>>(
  ({ className, ...props }, ref) => (
    <AlertPrimitive.Portal>
      <AlertPrimitive.Overlay className="fixed inset-0 z-50 bg-[#14110F]/50 data-[state=open]:animate-fade-in" />
      <AlertPrimitive.Content
        ref={ref}
        className={cn('fixed left-1/2 top-1/2 z-50 grid w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border border-line bg-bg p-6 shadow-xl', className)}
        {...props}
      />
    </AlertPrimitive.Portal>
  ),
);
AlertDialogContent.displayName = 'AlertDialogContent';

export const AlertDialogTitle = forwardRef<ElementRef<typeof AlertPrimitive.Title>, ComponentPropsWithoutRef<typeof AlertPrimitive.Title>>(({ className, ...props }, ref) => (
  <AlertPrimitive.Title ref={ref} className={cn('font-display text-2xl font-extrabold', className)} {...props} />
));
AlertDialogTitle.displayName = 'AlertDialogTitle';

export const AlertDialogDescription = forwardRef<ElementRef<typeof AlertPrimitive.Description>, ComponentPropsWithoutRef<typeof AlertPrimitive.Description>>(
  ({ className, ...props }, ref) => <AlertPrimitive.Description ref={ref} className={cn('text-[15px] text-muted', className)} {...props} />,
);
AlertDialogDescription.displayName = 'AlertDialogDescription';

export const AlertDialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)} {...props} />
);

export const AlertDialogCancel = forwardRef<ElementRef<typeof AlertPrimitive.Cancel>, ComponentPropsWithoutRef<typeof AlertPrimitive.Cancel>>(({ className, ...props }, ref) => (
  <AlertPrimitive.Cancel ref={ref} className={cn(buttonVariants({ variant: 'outline' }), className)} {...props} />
));
AlertDialogCancel.displayName = 'AlertDialogCancel';

export const AlertDialogAction = forwardRef<ElementRef<typeof AlertPrimitive.Action>, ComponentPropsWithoutRef<typeof AlertPrimitive.Action>>(({ className, ...props }, ref) => (
  <AlertPrimitive.Action ref={ref} className={cn(buttonVariants({ variant: 'danger' }), className)} {...props} />
));
AlertDialogAction.displayName = 'AlertDialogAction';
