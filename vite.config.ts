import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

export default defineConfig({
  base: '/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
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
        'data/surahs-meta.json',
      ],
      manifest: {
        name: 'القرآن الكريم مباشر',
        short_name: 'القرآن مباشر',
        description: 'إذاعات القرآن الكريم، الأذكار، السبحة ومواقيت الصلاة في تطبيق PWA سريع وحديث.',
        start_url: '/',
        scope: '/',
        id: '/',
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
            url: '/radio/egypt/',
            icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'المصحف الشريف',
            short_name: 'المصحف',
            url: '/mushaf/',
            icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'أذكار الصباح',
            short_name: 'الصباح',
            url: '/azkar/morning/',
            icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'مواقيت الصلاة',
            short_name: 'الصلاة',
            url: '/prayer-times/',
            icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,json,mp3}'],
        globIgnores: ['**/hls-*.js', 'docs/**', '**/amiri-quran-*', 'fonts/UthmanicHafs*'],
      },
    }),
  ],
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const norm = id.replace(/\\/g, '/');
          if (norm.includes('node_modules/hls.js')) return 'hls';
          if (norm.includes('node_modules/adhan')) return 'adhan';
          if (norm.includes('node_modules/dexie')) return 'dexie';
          if (norm.includes('node_modules/zod')) return 'zod';
          if (
            norm.includes('node_modules/react/') ||
            norm.includes('node_modules/react-dom/') ||
            norm.includes('node_modules/scheduler/') ||
            norm.includes('node_modules/zustand/')
          ) {
            return 'vendor';
          }
          return undefined;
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
