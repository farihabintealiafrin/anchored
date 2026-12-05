import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { buildCsp } from './src/config/csp.js';

// The one place to change the site's path. On GitHub Pages it's the repo name.
// For a custom domain later, change this to '/'.
export const BASE_PATH = '/anchored/';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  return {
    base: BASE_PATH,
    // Libraries get their own files, so an app update doesn't make her phone download
    // React or Supabase again. Charts load only when a room with a chart opens.
    build: {
      chunkSizeWarningLimit: 600,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/, priority: 30 },
              { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/, priority: 20 },
              { name: 'charts', test: /node_modules[\\/](recharts|d3-[a-z-]+|victory-vendor|decimal\.js-light|es-toolkit|immer|reselect|@reduxjs|react-redux|redux)[\\/]/, priority: 10 },
            ],
          },
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        // Strict Content-Security-Policy, added only to the built site
        // (the dev server needs inline scripts for hot reload).
        name: 'anchored-csp',
        apply: 'build',
        transformIndexHtml(html) {
          const csp = buildCsp(env.VITE_SUPABASE_URL);
          return html.replace(
            '<!--CSP-->',
            `<meta http-equiv="Content-Security-Policy" content="${csp}" />`
          );
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false, // registered in src/main.jsx so updates reload the app
        includeAssets: ['favicon.svg', 'robots.txt', 'apple-touch-icon.png'],
        manifest: {
          name: 'Anchored',
          short_name: 'Anchored',
          description: 'A quiet place to come back to.',
          start_url: BASE_PATH,
          scope: BASE_PATH,
          display: 'standalone',
          background_color: '#f6f1e7',
          theme_color: '#3b2a20',
          icons: [
            { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          navigateFallback: `${BASE_PATH}index.html`,
          // Only public book covers are cached (so the shelf works offline).
          // Replies from Supabase (your private data) are never stored in the service worker cache.
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.origin === 'https://covers.openlibrary.org',
              handler: 'CacheFirst',
              options: { cacheName: 'book-covers', expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
            },
          ],
        },
      }),
    ],
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.js'],
      include: ['src/**/*.test.{js,jsx}'],
    },
  };
});
