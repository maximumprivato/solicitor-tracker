'use client';

import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { cn } from '@/lib/utils';

export const Slider = forwardRef<ElementRef<typeof SliderPrimitive.Root>, ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & { thumbLabel?: string }>(
  ({ className, thumbLabel, ...props }, ref) => (
    <SliderPrimitive.Root ref={ref} className={cn('relative flex h-11 w-full touch-none select-none items-center', className)} {...props}>
      <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-line">
        <SliderPrimitive.Range className="absolute h-full bg-ink" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb aria-label={thumbLabel} className="block size-6 rounded-full border-2 border-ink bg-bg shadow" />
    </SliderPrimitive.Root>
  ),
);
Slider.displayName = 'Slider';
