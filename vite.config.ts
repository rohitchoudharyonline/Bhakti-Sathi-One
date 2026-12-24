import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const stripPrivilegedClientConfig = () => ({
  name: 'vite-plugin-strip-privileged-client-config',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    const normalizedId = id.replace(/\\/g, '/');
    if (normalizedId.includes('/node_modules/') || !/\.(tsx|ts|jsx|js)$/.test(normalizedId)) return null;

    const blockedValues = [
      'a9e18b43f76902cd98ef11',
      'r2_prod_key_77a9',
      'd1_token_bhaktisathi_prod_882',
    ];

    let transformed = code;
    for (const value of blockedValues) transformed = transformed.split(value).join('');
    return transformed === code ? null : { code: transformed, map: null };
  },
});

export default defineConfig(() => ({
  plugins: [
    stripPrivilegedClientConfig(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-holidays-hunt.png'],
      manifest: {
        id: '/',
        name: 'Holidays Hunt',
        short_name: 'HolidaysHunt',
        description: 'Book customized Family, Honeymoon, Pilgrimage, Leisure, Domestic & International tour packages with Holidays Hunt.',
        theme_color: '#9b0000',
        background_color: '#FAFAFA',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icon-holidays-hunt.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-holidays-hunt.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icon-holidays-hunt.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Keep the PWA install light: images are cached on demand instead of during every update.
        globPatterns: ['**/*.{js,css,html,ico,svg,woff,woff2}'],
        maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallbackDenylist: [
          /^\/api\//,
          /^\/sitemap\.xml(\/|$|\?)/i,
          /^\/llms\.txt(\/|$|\?)/i,
          /^\/llms-full\.txt(\/|$|\?)/i,
          /^\/robots\.txt(\/|$|\?)/i,
          /\.xml(\/|$|\?)/i,
          /\.txt(\/|$|\?)/i,
        ],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/(?:holidayshunt\.com|media\.holidayshunt\.com)\/.*\.(?:png|jpe?g|webp|avif|gif|svg)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'holidays-hunt-images',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
}));
