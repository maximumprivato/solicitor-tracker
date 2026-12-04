import type { ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { ProgressProvider } from '@/lib/store/provider';
import { AppShell } from '@/components/shell/AppShell';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

// Fonts are stored in the project (SIL Open Font Licence, see src/fonts) so builds
// never depend on downloading them from Google Fonts.
const display = localFont({ src: '../fonts/SofiaSansCondensed-800.woff2', weight: '800', variable: '--font-display', display: 'swap' });
const body = localFont({
  src: [
    { path: '../fonts/InstrumentSans-400.woff2', weight: '400' },
    { path: '../fonts/InstrumentSans-500.woff2', weight: '500' },
    { path: '../fonts/InstrumentSans-600.woff2', weight: '600' },
  ],
  variable: '--font-body',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Solicitor Apprenticeship Tracker', template: '%s · Apprentice Tracker' },
  description: 'Track Level 7 solicitor apprenticeship applications: deadlines, progress and prep.',
  robots: { index: false, follow: false },
  applicationName: 'Tracker',
  appleWebApp: { capable: true, title: 'Tracker', statusBarStyle: 'default' },
  icons: { icon: '/icon-192.png', apple: '/apple-touch-icon.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#120D0B' },
  ],
};

// Runs before paint so the saved theme never flashes the wrong colours.
const themeScript = `(function(){try{var t=localStorage.getItem('sat:theme');var d=t==='dark'||((!t||t==='system')&&matchMedia('(prefers-color-scheme: dark)').matches);var e=document.documentElement;if(d)e.classList.add('dark');e.style.colorScheme=d?'dark':'light';}catch(_){}})();`;

export default function RootLayout({ children, drawer }: { children: ReactNode; drawer: ReactNode }) {
  return (
    <html lang="en-GB" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ProgressProvider>
          <TooltipProvider delayDuration={300}>
            <AppShell drawer={drawer}>{children}</AppShell>
            <Toaster />
          </TooltipProvider>
        </ProgressProvider>
      </body>
    </html>
  );
}
