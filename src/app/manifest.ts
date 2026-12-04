import type { MetadataRoute } from 'next';

/** Lets the site be added to a phone's home screen and open full screen, like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Solicitor Apprenticeship Tracker',
    short_name: 'Tracker',
    description: 'Deadlines, progress and prep for solicitor apprenticeship applications.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#14110F',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
