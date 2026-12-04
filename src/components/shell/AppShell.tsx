'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogIn, Menu, Search, UserRound } from 'lucide-react';
import { useProgress } from '@/lib/store/provider';
import { writeThemePreference } from '@/lib/store/local';
import { cn } from '@/lib/utils';
import { Button } from '../ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '../ui/sheet';
import { AuthDialog } from './AuthDialog';
import { CommandPalette } from './CommandPalette';
import { ImportGuestDialog } from './ImportGuestDialog';
import { SaveStatus } from './SaveStatus';
import { MOBILE_MORE, MOBILE_PRIMARY, NAV, isActive } from './nav';
import { NavLink } from './NavLink';
import { MotionProvider } from '../MotionProvider';

function Wordmark() {
  return (
    <Link href="/" className="font-display text-[22px] font-extrabold uppercase leading-[0.9] tracking-tight">
      Apprentice
      <br />
      Tracker<span className="text-accent">.</span>
    </Link>
  );
}

/** Applies the theme saved in the profile and remembers it for the no-flash script in <head>. */
function ThemeController() {
  const { profile, hydrated } = useProgress();
  useEffect(() => {
    if (!hydrated) return;
    const apply = () => {
      const dark = profile.theme === 'dark' || (profile.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    };
    apply();
    writeThemePreference(profile.theme);
    if (profile.theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [profile.theme, hydrated]);
  return null;
}

function AccountButton({ onSignIn, compact }: { onSignIn: () => void; compact?: boolean }) {
  const { mode, email, hydrated } = useProgress();
  if (!hydrated) return <span className="size-11" />;
  if (mode === 'account') {
    return (
      <Link href="/settings#account" className={cn('inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm hover:bg-soft', compact && 'size-11 justify-center px-0')} title={email ?? 'Signed in'}>
        <UserRound className="h-5 w-5 shrink-0" aria-hidden />
        <span className={cn('truncate', compact && 'sr-only')}>{email ?? 'Signed in'}</span>
      </Link>
    );
  }
  return (
    <Button variant={compact ? 'ghost' : 'outline'} size={compact ? 'icon' : 'md'} onClick={onSignIn} className={cn(!compact && 'w-full')} aria-label={compact ? 'Sign in to sync' : undefined}>
      <LogIn aria-hidden />
      {!compact && 'Sign in to sync'}
    </Button>
  );
}

export function AppShell({ children, drawer }: { children: ReactNode; drawer: ReactNode }) {
  const pathname = usePathname();
  const [authOpen, setAuthOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Close the "More" sheet after navigating.
  useEffect(() => setMoreOpen(false), [pathname]);

  return (
    <MotionProvider>
    <div className="min-h-dvh">
      <a href="#main" className="sr-only z-[60] rounded-md bg-ink px-4 py-2 text-bg focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <ThemeController />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-bg px-4 py-6 lg:flex">
        <Wordmark />
        <nav aria-label="Main" className="mt-8 flex flex-col gap-0.5">
          {NAV.map((item) => {
            const active = isActive(item, pathname);
            return (
              <NavLink
                key={item.href}
                item={item}
                aria-current={active ? 'page' : undefined}
                className={cn('flex min-h-11 items-center gap-3 rounded-md px-3 text-[15px] font-medium hover:bg-soft', active ? 'bg-soft text-ink' : 'text-muted')}
              >
                <item.icon className={cn('h-5 w-5', active && 'text-ink')} aria-hidden />
                {item.label}
                {active && <span className="ml-auto h-5 w-[3px] rounded-full bg-ink" aria-hidden />}
              </NavLink>
            );
          })}
        </nav>
        <button type="button" onClick={() => setPaletteOpen(true)} className="mt-4 flex min-h-11 items-center gap-2 rounded-md border border-line px-3 text-sm text-muted hover:bg-soft">
          <Search className="h-4 w-4" aria-hidden />
          Jump to firm
          <kbd className="ml-auto rounded border border-line px-1.5 text-xs">Ctrl K</kbd>
        </button>
        <div className="mt-auto flex flex-col gap-3">
          <SaveStatus />
          <AccountButton onSignIn={() => setAuthOpen(true)} />
        </div>
      </aside>

      {/* Phone / tablet header */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-bg/95 px-4 backdrop-blur lg:hidden">
        <Link href="/" className="whitespace-nowrap font-display text-xl font-extrabold uppercase tracking-tight">
          <span className="hidden sm:inline">Apprentice </span>Tracker<span className="text-accent">.</span>
        </Link>
        <SaveStatus className="ml-auto" />
        <Button variant="ghost" size="icon" aria-label="Jump to firm" onClick={() => setPaletteOpen(true)} className="-mr-1">
          <Search aria-hidden />
        </Button>
        <AccountButton compact onSignIn={() => setAuthOpen(true)} />
      </header>

      <div className="lg:pl-60">
        <main id="main" className="mx-auto w-full max-w-content px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">
          {children}
        </main>
      </div>

      {/* Phone / tablet bottom bar: 4 tabs + More */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] lg:hidden">
        {MOBILE_PRIMARY.map((item) => {
          const active = isActive(item, pathname);
          return (
            <NavLink
              key={item.href}
              item={item}
              aria-current={active ? 'page' : undefined}
              className={cn('flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium', active ? 'text-ink' : 'text-muted')}
            >
              <item.icon className="h-5 w-5" aria-hidden strokeWidth={active ? 2.4 : 2} />
              {item.short}
              <span className={cn('h-[3px] w-6 rounded-full', active ? 'bg-ink' : 'bg-transparent')} aria-hidden />
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className={cn('flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium', MOBILE_MORE.some((i) => isActive(i, pathname)) ? 'text-ink' : 'text-muted')}
          aria-haspopup="dialog"
        >
          <Menu className="h-5 w-5" aria-hidden />
          More
          <span className={cn('h-[3px] w-6 rounded-full', MOBILE_MORE.some((i) => isActive(i, pathname)) ? 'bg-ink' : 'bg-transparent')} aria-hidden />
        </button>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4">
          <SheetTitle className="font-display text-2xl font-extrabold uppercase">More</SheetTitle>
          <SheetDescription className="sr-only">Other pages</SheetDescription>
          <ul className="mt-2 flex flex-col">
            {MOBILE_MORE.map((item) => (
              <li key={item.href} className="border-t border-line">
                <Link href={item.href} className="flex min-h-12 items-center gap-3 text-base font-medium" aria-current={isActive(item, pathname) ? 'page' : undefined}>
                  <item.icon className="h-5 w-5" aria-hidden />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>

      {drawer}
      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} />
      <ImportGuestDialog />
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
    </MotionProvider>
  );
}
