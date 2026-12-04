'use client';

import { Toaster as Sonner } from 'sonner';

/** shadcn/ui's current Toast component (built on sonner). */
export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      offset={88}
      mobileOffset={88}
      toastOptions={{
        classNames: {
          toast: 'group !bg-ink !text-bg !border-ink !rounded-lg !shadow-xl !font-sans',
          description: '!text-bg/80',
          actionButton: '!bg-accent !text-[#14110F] !font-semibold !min-h-9 !px-3',
        },
      }}
    />
  );
}
export { toast } from 'sonner';
