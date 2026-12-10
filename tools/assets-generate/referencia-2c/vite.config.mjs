import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    manifest: true,
    outDir: 'dist/fixture-2c',
    rollupOptions: {
      input: fileURLToPath(new URL('../../../src/three/fixtures/index.html', import.meta.url)),
    },
  },
});
