import { defineConfig } from 'vite';

// Extra hostnames for remote/cloud previews, e.g. VITE_ALLOWED_HOSTS=abc.style.dev
const extraHosts = (process.env.VITE_ALLOWED_HOSTS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

export default defineConfig({
  server: {
    port: 5173,
    host: true,
    strictPort: false,
    allowedHosts: extraHosts.length ? extraHosts : undefined,
  },
  preview: { port: 4173, host: true, allowedHosts: extraHosts.length ? extraHosts : undefined },
  build: { target: 'es2020', assetsInlineLimit: 0 },
});
