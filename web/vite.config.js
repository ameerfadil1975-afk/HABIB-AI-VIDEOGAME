import { defineConfig } from 'vite';

const allowedHosts = [
  'localhost',
  '127.0.0.1',
  '0x0dftjrv4-3004.agent37.app',
  'pv-354633778c2e-a37l-922c5aed-91d5-4033-8ab3-808ab8ff6db2.freebuff.site',
  process.env.PREVIEW_HOSTNAME,
].filter(Boolean);

export default defineConfig({
  // shared/tutor.mjs sits outside the web root and is imported by the game for offline AI answers.
  server: {
    host: '0.0.0.0',
    port: 3004,
    strictPort: true,
    allowedHosts,
    fs: { allow: ['..'] },
    proxy: {
      '/api': { target: 'http://127.0.0.1:8787', changeOrigin: true },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 3004,
    allowedHosts,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
  },
});
