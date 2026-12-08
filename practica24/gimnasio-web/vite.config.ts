import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const api = (process.env.VITE_API_URL ?? env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
  const apiEscapada = api.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return {
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script',
      devOptions: { enabled: false },
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'Gimnasio Titanes',
        short_name: 'Titanes',
        description: 'Consulta las clases del gimnasio, revisa sus horarios e inscríbete.',
        lang: 'es',
        scope: '/',
        start_url: '/',
        display: 'standalone',
        theme_color: '#0f2233',
        background_color: '#f4f7fa',
        screenshots: [
          {
            src: '/screenshots/catalogo-escritorio.png',
            sizes: '2732x1536',
            type: 'image/png',
            form_factor: 'wide',
            label: 'Catálogo de clases en escritorio',
          },
          {
            src: '/screenshots/catalogo-movil.png',
            sizes: '780x1688',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'Catálogo de clases en móvil',
          },
        ],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: new RegExp(`^${apiEscapada}/clases(?:/\\d+)?(?:\\?.*)?$`),
            method: 'GET',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-clases',
              networkTimeoutSeconds: 4,
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 40, maxAgeSeconds: 24 * 60 * 60 },
            },
          },
          {
            urlPattern: new RegExp(`^${apiEscapada}/img/`),
            method: 'GET',
            handler: 'CacheFirst',
            options: {
              cacheName: 'api-imagenes',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 60, maxAgeSeconds: 30 * 24 * 60 * 60 },
            },
          },
        ],
      },
    }),
  ],
  };
});
