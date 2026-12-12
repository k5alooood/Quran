import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: [
        'favicon-16.png',
        'favicon-32.png',
        'favicon-48.png',
        'icon-180.png',
        'icon.svg',
        'icon-simple.svg',
        'audio/takbeer.mp3',
        'data/worldwide-quran-radio.json',
      ],
      manifest: {
        name: 'القرآن الكريم مباشر',
        short_name: 'القرآن مباشر',
        description: 'إذاعات القرآن الكريم، الأذكار، السبحة ومواقيت الصلاة في تطبيق PWA سريع وحديث.',
        start_url: './',
        scope: './',
        id: './',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui', 'window-controls-overlay'],
        orientation: 'any',
        background_color: '#0e0d0a',
        theme_color: '#0e0d0a',
        lang: 'ar',
        dir: 'rtl',
        categories: ['music', 'lifestyle', 'education'],
        prefer_related_applications: false,
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon-180.png', sizes: '180x180', type: 'image/png' },
        ],
        shortcuts: [
          {
            name: 'إذاعة القرآن الكريم القاهرة',
            short_name: 'القاهرة',
            url: './?s=eg',
            icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'أذكار الصباح',
            short_name: 'الصباح',
            url: './#azCard',
            icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'مواقيت الصلاة',
            short_name: 'الصلاة',
            url: './#prayerSection',
            icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,json,mp3}'],
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/mp3quran\.net\/api\/v3\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'quran-mp3quran-api-v1',
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 60 * 60 * 24,
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'quran-google-fonts-v1',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
          {
            // Never cache live radio streams; only serve explicitly downloaded offline recitations
            urlPattern: /^https:\/\/.*\.mp3(?:\?.*)?$/i,
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'zustand', '@tanstack/react-query', 'zod'],
          adhan: ['adhan'],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/unit/**/*.test.{ts,tsx}', 'tests/integration/**/*.test.{ts,tsx}'],
  },
});
