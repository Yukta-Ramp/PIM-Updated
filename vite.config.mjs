import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const root = fileURLToPath(new URL('./web', import.meta.url)).replace(/\\/g, '/');

export default defineConfig({
  root,
  publicDir: `${root}/public`,
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@ds$/, replacement: `${root}/ds/index.js` },
      { find: /^@ds\/(.*)$/, replacement: `${root}/ds/$1` },
      { find: /^@styles\/(.*)$/, replacement: `${root}/styles/$1` },
    ],
  },
  server: {
    host: '127.0.0.1',
    port: 5191,
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:5190', '/storage': 'http://127.0.0.1:5190' },
  },
});
