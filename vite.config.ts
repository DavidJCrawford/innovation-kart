import { defineConfig } from 'vite';

export default defineConfig({
  base: '/innovation-kart/',
  build: { target: 'es2022', chunkSizeWarningLimit: 1400 },
  server: { host: true },
});
