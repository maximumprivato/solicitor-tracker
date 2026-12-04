'use client';

import { useEffect, useRef, useState } from 'react';
import { relativeTime } from '@/lib/dates';
import { countWords } from '@/lib/words';
import { useProgress } from '@/lib/store/provider';
import { cn } from '@/lib/utils';
import { Textarea } from '../ui/input';

/**
 * Autosaving textarea. Keeps its own text while focused so incoming sync
 * updates never clobber what's being typed; commits after a short pause.
 */
export function AutosaveTextarea({
  id,
  label,
  value,
  updatedAt,
  onCommit,
  limit,
  rows = 6,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  updatedAt: string | null;
  onCommit: (text: string) => void;
  limit?: number | null;
  rows?: number;
  placeholder?: string;
}) {
  const [text, setText] = useState(value);
  const focused = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { mode, saveStatus } = useProgress();
  const [, force] = useState(0);

  useEffect(() => {
    if (!focused.current) setText(value);
  }, [value]);

  useEffect(() => {
    const t = setInterval(() => force((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const change = (v: string) => {
    setText(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onCommit(v), 400);
  };

  const words = countWords(text);
  const over = limit ? words > limit : false;
  const pending = text !== value;
  const savedText = pending
    ? 'Saving…'
    : updatedAt && !updatedAt.startsWith('1970')
      ? `${mode === 'account' && saveStatus === 'offline' ? 'Saved on this device' : 'Saved'} ${relativeTime(updatedAt)}`
      : '';

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <Textarea
        id={id}
        rows={rows}
        value={text}
        placeholder={placeholder}
        onFocus={() => (focused.current = true)}
        onBlur={() => {
          focused.current = false;
          if (timer.current) clearTimeout(timer.current);
          if (text !== value) onCommit(text);
        }}
        onChange={(e) => change(e.target.value)}
        aria-describedby={`${id}-meta`}
      />
      <div id={`${id}-meta`} className="mt-1 flex justify-between gap-2 text-[13px] text-muted" aria-live="polite">
        <span className={cn('tnum', over && 'font-semibold text-danger')}>
          {words} word{words === 1 ? '' : 's'}
          {limit ? ` of ${limit}${over ? ' (over the limit)' : ''}` : ''}
        </span>
        <span>{savedText}</span>
      </div>
    </div>
  );
}
