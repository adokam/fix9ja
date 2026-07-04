import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        cleanupOutdatedCaches: true,
        navigateFallbackDenylist: [/^\/api\//, /^https:\/\/api\.cloudinary\.com\//],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/api\.cloudinary\.com\//,
            handler: 'NetworkOnly',
            options: {
              cacheName: 'cloudinary-upload-network-only',
            },
          },
        ],
      },
      manifest: {
        name: 'Fix9ja - Your Home, Completely Sorted',
        short_name: 'Fix9ja',
        start_url: '/',
        display: 'standalone',
        background_color: '#2A5A27',
        theme_color: '#0A192F',
        orientation: 'portrait',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  server: { port: 5173 },
})
