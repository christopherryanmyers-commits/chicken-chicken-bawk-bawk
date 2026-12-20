import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  base: './',
  build: { target: 'es2021', chunkSizeWarningLimit: 1600 },
  plugins: [VitePWA({
    registerType: 'prompt', injectRegister: false,
    workbox: { globPatterns: ['**/*.{js,css,html,webp,png,svg,woff2,mp3,m4a}'], maximumFileSizeToCacheInBytes: 5_000_000, cleanupOutdatedCaches: true },
    manifest: { name: 'Chicken Chicken Bawk Bawk', short_name: 'Chicken Chicken', start_url: './', scope: './', display: 'standalone', display_override: ['fullscreen', 'standalone'], orientation: 'landscape', background_color: '#27364f', theme_color: '#27364f',
      icons: [{ src: 'icon192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon512.png', sizes: '512x512', type: 'image/png' }] },
  })],
  test: { include: ['tests/*.test.ts'] },
} as any);
