import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const APP_BASE = '/hanzi-studio-hvl/';

function localHanziDataPlugin(): Plugin {
  const dataDir = path.resolve(import.meta.dirname, 'node_modules/hanzi-writer-data');
  return {
    name: 'local-hanzi-data',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url) return next();
        const urlPath = decodeURIComponent(req.url.split('?')[0]);
        const match = urlPath.match(/\/hanzi-data\/([^/]+\.json)$/);
        if (!match) return next();
        const filePath = path.join(dataDir, path.basename(match[1]));
        if (fs.existsSync(filePath)) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'public, max-age=86400');
          fs.createReadStream(filePath).pipe(res);
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  base: APP_BASE,
  plugins: [
    react(),
    localHanziDataPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icon.svg',
        'icon-192.png',
        'icon-512.png',
        'icon-maskable-512.png',
      ],
      manifest: {
        name: 'Hanzi Studio — Chino Simplificado',
        short_name: 'Hanzi Studio',
        description:
          'Aprende chino simplificado: caracteres, pinyin, orden de trazos, práctica con dedo o lápiz, tarjetas y juegos.',
        lang: 'es',
        start_url: APP_BASE,
        scope: APP_BASE,
        display: 'standalone',
        orientation: 'any',
        background_color: '#faf6ef',
        theme_color: '#b91c1c',
        categories: ['education'],
        icons: [
          {
            src: `${APP_BASE}icon-192.png`,
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: `${APP_BASE}icon-512.png`,
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: `${APP_BASE}icon-maskable-512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: `${APP_BASE}icon.svg`,
            sizes: 'any',
            type: 'image/svg+xml',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,json}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/npm\/hanzi-writer-data/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'hanzi-cdn-strokes',
              expiration: {
                maxEntries: 500,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
        ],
      },
    }),
  ],
});
