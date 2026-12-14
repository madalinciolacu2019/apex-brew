import type { CapacitorConfig } from '@capacitor/cli';

const publicSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

const config: CapacitorConfig = {
  appId: 'com.coffeexf1.app',
  appName: 'Coffee x F1',
  webDir: 'public',
  ...(publicSiteUrl
    ? {
        server: {
          url: publicSiteUrl,
          cleartext: publicSiteUrl.startsWith('http://'),
        },
      }
    : {}),
};

export default config;
