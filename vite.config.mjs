// Borrows clane-client's toolchain and DS so the prototype installs nothing.
import { defineConfig } from 'file:///C:/git/clane.ai/clane-client/node_modules/vite/dist/node/index.js';
import react from 'file:///C:/git/clane.ai/clane-client/node_modules/@vitejs/plugin-react/dist/index.js';

const CLIENT = 'C:/git/clane.ai/clane-client';
const nm = (p) => `${CLIENT}/node_modules/${p}`;

export default defineConfig({
  root: new URL('./web', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'),
  publicDir: `${CLIENT}/public`,
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^react$/, replacement: nm('react') },
      { find: /^react\/(.*)$/, replacement: nm('react/$1') },
      { find: /^react-dom$/, replacement: nm('react-dom') },
      { find: /^react-dom\/(.*)$/, replacement: nm('react-dom/$1') },
      { find: /^lucide-react$/, replacement: nm('lucide-react') },
      { find: /^dompurify$/, replacement: nm('dompurify') },
      { find: /^@ds$/, replacement: `${CLIENT}/src/ds/index.js` },
      { find: /^@ds\/(.*)$/, replacement: `${CLIENT}/src/ds/$1` },
      { find: /^@styles\/(.*)$/, replacement: `${CLIENT}/src/styles/$1` },
    ],
    dedupe: ['react', 'react-dom'],
  },
  server: {
    host: '127.0.0.1',
    port: 5191,
    strictPort: true,
    fs: { allow: [CLIENT, new URL('.', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')] },
    proxy: { '/api': 'http://127.0.0.1:5190', '/storage': 'http://127.0.0.1:5190' },
  },
});
