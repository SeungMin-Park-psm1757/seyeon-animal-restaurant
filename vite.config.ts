import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [react(), VitePWA({
    registerType: 'prompt',
    includeAssets: ['icons/*.png', 'icons/*.svg'],
    manifest: {
      name: '세연이의 냠냠 동물마을', short_name: '동물마을', lang: 'ko',
      description: '밥 먹고 놀고 꽃도 키워요',
      theme_color: '#99e4ff', background_color: '#99e4ff',
      display: 'standalone', orientation: 'portrait', start_url: './', scope: './',
      icons: [
        { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'icons/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
      ]
    },
    workbox: { globPatterns: ['**/*.{js,css,html,mp3,png,svg,woff2,webmanifest}'], maximumFileSizeToCacheInBytes: 4 * 1024 * 1024, cleanupOutdatedCaches: true, clientsClaim: true }
  })],
  test: { include: ['tests/unit/**/*.test.ts'] }
});
