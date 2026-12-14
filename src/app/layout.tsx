import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono, Orbitron } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import MobileBottomNav from '@/components/MobileBottomNav';
import CookieBanner from '@/components/CookieBanner';
import { getCanonicalSiteUrl } from '@/lib/siteConfig';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const orbitron = Orbitron({
  variable: '--font-orbitron',
  subsets: ['latin'],
  weight: ['400', '700', '900'],
});

export const metadata: Metadata = {
  metadataBase: new URL(getCanonicalSiteUrl()),
  applicationName: 'Coffee x F1',
  title: 'Coffee x F1 | APEX Paddock Café & Bistro',
  description:
    'Precision specialty coffee, all-day bistro dining, table reservations, and Order Ahead in RON. Multi-location motorsport-inspired hospitality.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'Coffee x F1',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#06070c',
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${orbitron.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[#07070b] text-white font-sans overflow-x-hidden"
      >
        <Providers>
          <Navbar />
          <div className="flex-1">{children}</div>
          <MobileBottomNav />
          <Footer />
          <CookieBanner />
        </Providers>
      </body>
    </html>
  );
}
