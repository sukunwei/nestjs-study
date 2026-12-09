import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

/**
 * The console and the API share an origin in development: the dev server
 * forwards the API's paths to the backend. That keeps the browser's
 * cross-origin rules out of it, and the backend keeps serving no
 * cross-origin requests.
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/nest-zero-to-one': {
        target: process.env.VITE_API_TARGET ?? 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    // jsdom only has a localStorage when the page has an origin.
    environmentOptions: {
      jsdom: { url: 'http://localhost:5173' },
    },
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
  },
});
