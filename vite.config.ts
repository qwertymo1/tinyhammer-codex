/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';
import type { Plugin } from 'vite';
import { readDataDir } from './src/lib/data/readFiles.ts';
import { validateCodex } from './src/lib/data/validate.ts';

/** Fails the build (and so the deploy) when any data file is broken, naming the file and field. */
function validateData(): Plugin {
  return {
    name: 'validate-data',
    buildStart() {
      const { errors } = validateCodex(readDataDir(import.meta.dirname));
      if (errors.length) this.error('Data files have errors:\n' + errors.join('\n'));
    },
  };
}

export default defineConfig({
  base: '/tinyhammer-codex/',
  define: {
    __APP_VERSION__: JSON.stringify((process.env.GIT_SHA ?? 'dev').slice(0, 7)),
  },
  plugins: [
    validateData(),
    svelte(),
    VitePWA({
      // A new version waits until the player taps Reload (UpdateBar), so it never swaps mid-game.
      registerType: 'prompt',
      includeAssets: ['icons/*.png', 'icons/*.svg'],
      manifest: {
        name: 'Tinyhammer Codex',
        short_name: 'Codex',
        description: 'Rules, army builder and battle tracker for Tinyhammer games.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#110e0c',
        theme_color: '#110e0c',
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
        globIgnores: ['**/sw-handover.js'],
        importScripts: ['sw-handover.js'],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
});
