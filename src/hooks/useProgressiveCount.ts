'use client';

import { useEffect, useState } from 'react';

/**
 * Render the first `first` items straight away and the rest in small batches,
 * one per task, so a long list never blocks a slower phone for long.
 */
export function useProgressiveCount(total: number, first = 16, step = 12): number {
  const [count, setCount] = useState(first);
  useEffect(() => {
    if (count >= total) return;
    const id = window.setTimeout(() => setCount((c) => c + step), 16);
    return () => window.clearTimeout(id);
  }, [count, total, step]);
  return Math.min(total, count);
}
