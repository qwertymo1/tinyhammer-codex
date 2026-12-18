/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/tinyhammer-codex/',
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'icons/*.svg'],
      manifest: {
        name: 'Tinyhammer Codex',
        short_name: 'Codex',
        description: 'Rules, army builder and battle tracker for Tinyhammer games.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0d0b0a',
        theme_color: '#0d0b0a',
        start_url: '/tinyhammer-codex/',
        scope: '/tinyhammer-codex/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,json}'],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
});
