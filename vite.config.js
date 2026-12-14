import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: '/inova-awards-portfolio/',
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
  },
});
