export const dynamic = 'force-static'

import type { MetadataRoute } from 'next'

// Lets families add Tug Buddies to a phone or tablet home screen like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Tug Buddies',
    short_name: 'Tug Buddies',
    description: 'Learn together, pull together: tug-of-war learning games for children aged 3–11.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#f7f5ff',
    theme_color: '#6b46f2',
    categories: ['education', 'kids', 'games'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
