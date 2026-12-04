'use client';

import type { ReactNode } from 'react';
import { LazyMotion } from 'framer-motion';

// Animation code is loaded after the page is interactive; only the star uses it.
const loadFeatures = () => import('@/lib/motion-features').then((m) => m.default);

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      {children}
    </LazyMotion>
  );
}
