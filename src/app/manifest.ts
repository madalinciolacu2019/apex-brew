import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Coffee x F1',
    short_name: 'Coffee x F1',
    description:
      'Coffee x F1 — Luxury motorsport specialty coffee, all-day bistro dining, table reservations, Order Ahead, and Digital Paddock Pass.',
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    orientation: 'portrait-primary',
    background_color: '#06070c',
    theme_color: '#06070c',
    categories: ['food', 'lifestyle', 'shopping'],
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Menu (RON)',
        short_name: 'Menu',
        description: 'Browse specialty coffee, bistro food, and allergens.',
        url: '/menu',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Order Ahead',
        short_name: 'Order',
        description: 'Place a pickup, scheduled, or dine-in order ahead.',
        url: '/order-ahead',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Reserve a Table',
        short_name: 'Reserve',
        description: 'Book an interactive floor plan table.',
        url: '/reservations',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Paddock Pass',
        short_name: 'Loyalty',
        description: 'View loyalty points, tier status, and rewards.',
        url: '/paddock-pass',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  };
}
