'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FIRMS } from '@/lib/firms';
import { NAV } from './nav';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '../ui/command';
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog';

/** Ctrl/Cmd+K: jump to any firm or page. */
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href, { scroll: false });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[15%] translate-y-0 p-0" hideClose>
        <DialogTitle className="sr-only">Jump to a firm or page</DialogTitle>
        <Command label="Jump to a firm or page">
          <CommandInput placeholder="Type a firm or page…" />
          <CommandList>
            <CommandEmpty>Nothing found.</CommandEmpty>
            <CommandGroup heading="Pages">
              {NAV.map((n) => (
                <CommandItem key={n.href} value={`page ${n.label}`} onSelect={() => go(n.href)}>
                  <n.icon className="h-4 w-4" aria-hidden />
                  {n.label}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Firms">
              {FIRMS.map((f) => (
                <CommandItem key={f.id} value={`${f.name} ${f.cities.join(' ')}`} onSelect={() => go(`/firms/${f.id}`)}>
                  {f.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
